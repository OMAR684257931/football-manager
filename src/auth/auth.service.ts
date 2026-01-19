import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthDto } from './dto/auth.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    @InjectQueue('team-creation') private teamQueue: Queue,
  ) {}

  async handleAuth(dto: AuthDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (user) {
      const isValid = await bcrypt.compare(dto.password, user.password);
      if (!isValid) throw new UnauthorizedException('Invalid Credentials');

      return this.signToken(user.id, user.email);
    }
    if (!dto.confirmPassword) {
      throw new BadRequestException(
        'User not found. Please provide confirmPassword to register.',
      );
    }
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException(
        'Password and Confirm Password do not match',
      );
    }
    return this.register(dto);
  }

  private async register(dto: AuthDto) {
    const hash = await bcrypt.hash(dto.password, 10);
    const newUser = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hash,
      },
    });
    await this.teamQueue.add('generate-squad', {
      userId: newUser.id,
      email: newUser.email,
    });

    return this.signToken(newUser.id, newUser.email);
  }

  private async signToken(userId: number, email: string) {
    const payload = { sub: userId, email };
    return {
      access_token: await this.jwt.signAsync(payload),
    };
  }
}
