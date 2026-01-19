import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GetMarketDto, SellPlayerDto } from './dto/market.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class MarketService {
  constructor(private prisma: PrismaService) {}
  async getMarket(filters: GetMarketDto) {
    const { skip, take, teamName, playerName, maxPrice } = filters;

    const where: Prisma.PlayerWhereInput = {
      isOnTransferList: true,
    };

    if (teamName) {
      where.team = {
        name: { contains: teamName, mode: 'insensitive' },
      };
    }
    if (playerName) {
      where.OR = [
        { firstName: { contains: playerName, mode: 'insensitive' } },
        { lastName: { contains: playerName, mode: 'insensitive' } },
      ];
    }
    if (maxPrice) {
      where.askingPrice = { lte: maxPrice };
    }

    const [players, total] = await Promise.all([
      this.prisma.player.findMany({
        where,
        skip,
        take,
        include: { team: { select: { name: true, country: true } } },
      }),
      this.prisma.player.count({ where }),
    ]);

    return {
      data: players,
      meta: { total, skip, take },
    };
  }

  async sellPlayer(userId: number, playerId: number, dto: SellPlayerDto) {
    const player = await this.prisma.player.findFirst({
      where: { id: playerId, team: { userId } },
    });

    if (!player) {
      throw new NotFoundException('Player not found in your team');
    }

    if (player.isOnTransferList) {
    }

    return this.prisma.player.update({
      where: { id: playerId },
      data: {
        isOnTransferList: true,
        askingPrice: dto.askingPrice,
      },
    });
  }

  async removePlayerFromList(userId: number, playerId: number) {
    const player = await this.prisma.player.findFirst({
      where: { id: playerId, team: { userId } },
    });

    if (!player) {
      throw new NotFoundException('Player not found in your team');
    }

    if (!player.isOnTransferList) {
      throw new BadRequestException('Player is not currently on the market');
    }

    return this.prisma.player.update({
      where: { id: playerId },
      data: {
        isOnTransferList: false,
        askingPrice: null,
      },
    });
  }

  async buyPlayer(buyerId: number, playerId: number) {
    const buyerTeam = await this.prisma.team.findUnique({
      where: { userId: buyerId },
      include: { players: true },
    });

    if (!buyerTeam) {
      throw new NotFoundException('You do not have a team to buy players');
    }

    if (buyerTeam.players.length >= 25) {
      throw new BadRequestException(
        'Transaction Failed: Your team has reached the limit of 25 players',
      );
    }

    const playerToBuy = await this.prisma.player.findUnique({
      where: { id: playerId },
      include: { team: { include: { players: true } } },
    });

    if (!playerToBuy || !playerToBuy.isOnTransferList) {
      throw new BadRequestException('Player is not valid for sale');
    }

    if (playerToBuy.team.userId === buyerId) {
      throw new BadRequestException('You cannot buy your own player');
    }
    if (playerToBuy.team.players.length <= 15) {
      throw new BadRequestException(
        'Transaction Failed: Seller team cannot drop below 15 players',
      );
    }
    const askingPrice = Number(playerToBuy.askingPrice);
    const finalPrice = askingPrice * 0.95;

    if (Number(buyerTeam.budget) < finalPrice) {
      throw new BadRequestException(
        `Insufficient funds. Cost: ${finalPrice}, Budget: ${buyerTeam.budget}`,
      );
    }

    return this.prisma.$transaction([
      this.prisma.team.update({
        where: { id: buyerTeam.id },
        data: { budget: { decrement: finalPrice } },
      }),

      this.prisma.team.update({
        where: { id: playerToBuy.teamId },
        data: { budget: { increment: finalPrice } },
      }),

      this.prisma.player.update({
        where: { id: playerToBuy.id },
        data: {
          teamId: buyerTeam.id,
          isOnTransferList: false,
          askingPrice: null,
          value: Number(playerToBuy.value) * (1 + Math.random() * 0.2),
        },
      }),
    ]);
  }
}
