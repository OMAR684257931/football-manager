import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class GetMarketDto {
  @ApiPropertyOptional({ description: 'Filter by Team Name' })
  @IsOptional()
  @IsString()
  teamName?: string;

  @ApiPropertyOptional({ description: 'Filter by Player Name' })
  @IsOptional()
  @IsString()
  playerName?: string;

  @ApiPropertyOptional({ description: 'Filter by Maximum Price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  maxPrice?: number;

  @ApiPropertyOptional({
    description: 'Pagination: Records to skip',
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  skip?: number = 0;

  @ApiPropertyOptional({
    description: 'Pagination: Records to take',
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  take?: number = 20;
}

export class SellPlayerDto {
  @ApiProperty({
    description: 'The price you want to sell the player for',
    example: 1000000,
  })
  @IsNumber()
  @IsPositive({ message: 'Asking price must be a positive number' })
  askingPrice: number;
}
