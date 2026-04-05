import { Elysia } from "elysia";
import { DomainError } from "./errors";

export const domainErrorHandler = new Elysia({ name: "domain-error-handler" })
  .onError(({ error, set }) => {
    if (error instanceof DomainError) {
      set.status = error.statusCode;
      return { error: error.message };
    }
  });
