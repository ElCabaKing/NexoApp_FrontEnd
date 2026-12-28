import { ApiError } from '../../../shared/api/client';
import { describeError } from '../../../shared/api/errors';

const FIELDS: Record<string, string> = {
  subject: 'El asunto',
  html: 'El contenido HTML',
  text: 'El texto plano',
};

function translate(message: string): string {
  const [first] = message.split(' ');
  const field = FIELDS[first] ?? 'La plantilla';
  const unknown = /uses an unknown placeholder: (.+)$/.exec(message);
  if (unknown) return `${field} usa una variable que no existe: ${unknown[1]}`;
  const required = /must contain (\{\{\w+\}\})$/.exec(message);
  if (required) return `${field} debe incluir ${required[1]}`;
  if (message.includes('should not be empty')) return `${field} no puede quedar vacío`;
  const long = /shorter than or equal to (\d+) characters/.exec(message);
  if (long) return `${field} supera el máximo de ${long[1]} caracteres`;
  return `${field} tiene un error`;
}

/**
 * The reasons a template was refused, in Spanish. Empty for any other failure,
 * such as a lost connection, which says nothing about the template.
 */
export function templateErrors(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.status !== 400) return [];
  if (error.messages.length === 0) return [describeError(error)];
  return [...new Set(error.messages.map(translate))];
}
