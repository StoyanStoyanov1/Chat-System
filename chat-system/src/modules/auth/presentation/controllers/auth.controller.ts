import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { ThrottlePolicy } from '../../../../shared/presentation/throttling/throttle-policy';
import { GetUserByIdUseCase } from '../../../users/application/use-cases/get-user-by-id.use-case';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import { RegisterUseCase } from '../../application/use-cases/register.use-case';
import { AuthUserResponseDto } from '../dto/auth-user-response.dto';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { JwtAuthGuard, type AuthenticatedRequest } from '../guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUseCase: RegisterUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
  ) {}

  @Post('register')
  @ThrottlePolicy('auth')
  async register(
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    input: RegisterDto,
  ): Promise<AuthUserResponseDto> {
    const user = await this.registerUseCase.execute(input);

    return new AuthUserResponseDto(user);
  }

  @Post('login')
  @ThrottlePolicy('auth')
  async login(
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    input: LoginDto,
  ): Promise<{ accessToken: string; tokenType: 'Bearer' }> {
    return this.loginUseCase.execute(input);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() request: AuthenticatedRequest): Promise<AuthUserResponseDto> {
    const userId = request.user?.sub;

    if (!userId) {
      throw new UnauthorizedException('Missing authenticated user');
    }

    const user = await this.getUserByIdUseCase.execute(userId);

    return new AuthUserResponseDto(user);
  }
}
