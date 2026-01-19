import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { MarketService } from './market.service';
import { GetMarketDto, SellPlayerDto } from './dto/market.dto';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Market')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('market')
export class MarketController {
  constructor(private readonly marketService: MarketService) {}

  @Get()
  @ApiOperation({ summary: 'View Transfer Market' })
  @ApiResponse({
    status: 200,
    description: 'List of players currently for sale',
  })
  async getMarket(@Query() filters: GetMarketDto) {
    return this.marketService.getMarket(filters);
  }

  @Post('sell/:playerId')
  @ApiOperation({ summary: 'List a player for sale' })
  @ApiResponse({ status: 200, description: 'Player added to transfer list' })
  @ApiResponse({ status: 404, description: 'Player not found in your team' })
  async sellPlayer(
    @Request() req,
    @Param('playerId', ParseIntPipe) playerId: number,
    @Body() dto: SellPlayerDto,
  ) {
    return this.marketService.sellPlayer(req.user.userId, playerId, dto);
  }

  @Delete('sell/:playerId')
  @ApiOperation({ summary: 'Remove a player from the transfer list' })
  @ApiResponse({ status: 200, description: 'Player removed from market' })
  @ApiResponse({ status: 400, description: 'Player was not on market' })
  async removePlayerFromList(
    @Request() req,
    @Param('playerId', ParseIntPipe) playerId: number,
  ) {
    return this.marketService.removePlayerFromList(req.user.userId, playerId);
  }

  @Post('buy/:playerId')
  @ApiOperation({ summary: 'Buy a player (Cost: 95% of asking price)' })
  @ApiResponse({ status: 200, description: 'Transfer successful' })
  @ApiResponse({
    status: 400,
    description: 'Insufficient funds, or Team size limits (15-25) violated',
  })
  async buyPlayer(
    @Request() req,
    @Param('playerId', ParseIntPipe) playerId: number,
  ) {
    return this.marketService.buyPlayer(req.user.userId, playerId);
  }
}
