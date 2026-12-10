import { SetMetadata, type ExecutionContext } from '@nestjs/common';

export type ThrottlePolicyName = 'auth' | 'messages';

const THROTTLE_POLICY_KEY = 'throttle-policy';

export const ThrottlePolicy = (policy: ThrottlePolicyName) =>
  SetMetadata(THROTTLE_POLICY_KEY, policy);

export function isHttpContext(context: ExecutionContext): boolean {
  return context.getType() === 'http';
}

export function getThrottlePolicy(context: ExecutionContext): ThrottlePolicyName | undefined {
  const policy: unknown =
    Reflect.getMetadata(THROTTLE_POLICY_KEY, context.getHandler()) ??
    Reflect.getMetadata(THROTTLE_POLICY_KEY, context.getClass());

  return policy === 'auth' || policy === 'messages' ? policy : undefined;
}

export function isAuthenticatedRequest(context: ExecutionContext): boolean {
  const request = context.switchToHttp().getRequest<{ user?: unknown }>();

  return request.user !== undefined;
}
