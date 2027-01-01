/**
 * Whether a request for the AI panel (`genoffice:ask-assistant`) also opens it.
 * Live voice tells in its own bar how the request stands, and leaves the panel
 * as the user has it.
 */
export const opensPanel = (request: Event): boolean =>
  (request as Event & { quiet?: boolean }).quiet !== true
