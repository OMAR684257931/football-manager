import { Module } from '@nestjs/common';
import { TeamService } from './team.service';
import { TeamController } from './team.controller';
import { TeamProcessor } from './team.processor';

@Module({
  controllers: [TeamController],
  providers: [TeamService, TeamProcessor],
})
export class TeamModule {}
