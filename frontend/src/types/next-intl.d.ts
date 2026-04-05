import type { MessagesExact } from "../messages/en";

declare global {
  interface IntlMessages extends MessagesExact {}
}
