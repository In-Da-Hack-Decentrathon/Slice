export class DomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string, id: string) {
    super(`${entity} not found: ${id}`, 404);
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, 400);
  }
}

/** Field-keyed validation for API consumers (Story 3 — save blocked with field-level messaging). */
export class FieldValidationError extends DomainError {
  constructor(public readonly fields: Record<string, string>) {
    super("Validation failed", 422);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = "Unauthorized") {
    super(message, 403);
  }
}

/** Credential or token failures (prefer 401 over 403 for auth semantics). */
export class AuthenticationError extends DomainError {
  constructor(message = "Authentication failed") {
    super(message, 401);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message, 409);
  }
}

/** Live/on-chain repositories are not wired yet; use ONLY_MOCK=true for local dev. */
export function liveModeNotImplemented(component: string): never {
  throw new Error(
    `${component} is not implemented for ONLY_MOCK=false (on-chain mode). ` +
      `Set ONLY_MOCK=true in .env for local development (see .env.example).`,
  );
}
