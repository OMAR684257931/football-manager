import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { TeamService } from './team.service';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Team')
@ApiBearerAuth()
@Controller('team')
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  @UseGuards(AuthGuard('jwt'))
  @Get()
  @ApiOperation({ summary: 'Get my team and players' })
  @ApiResponse({
    status: 200,
    description: 'Returns the team details and squad of 20 players.',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Team generation in progress' })
  async getMyTeam(@Request() req) {
    return this.teamService.getMyTeam(req.user.userId);
  }
}
