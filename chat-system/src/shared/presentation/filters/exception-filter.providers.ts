import type { Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { AllExceptionsFilter } from './all-exceptions.filter';
import { DomainExceptionFilter } from './domain-exception.filter';

export const exceptionFilterProviders: Provider[] = [
  { provide: APP_FILTER, useClass: AllExceptionsFilter },
  { provide: APP_FILTER, useClass: DomainExceptionFilter },
];
