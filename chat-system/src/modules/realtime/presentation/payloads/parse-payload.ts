import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { InvalidPayloadError } from '../../domain/errors/invalid-payload.error';

export async function parsePayload<T extends object>(
  type: new () => T,
  payload: unknown,
): Promise<T> {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new InvalidPayloadError(['payload must be an object']);
  }

  const instance = plainToInstance(type, payload);

  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  if (errors.length > 0) {
    throw new InvalidPayloadError(
      errors.flatMap((error) => Object.values(error.constraints ?? {})),
    );
  }

  return instance;
}
