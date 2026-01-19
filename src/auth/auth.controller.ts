import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthDto } from './dto/auth.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post()
  @ApiOperation({
    summary:
      'Single Flow: Login if exists, Register if new (requires confirmPassword)',
  })
  @ApiResponse({ status: 200, description: 'Success. Returns JWT Token.' })
  @ApiResponse({
    status: 400,
    description: 'Missing confirmPassword (for new users) or Mismatch.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid Password (for existing users).',
  })
  async authenticate(@Body() dto: AuthDto) {
    return this.authService.handleAuth(dto);
  }
}
