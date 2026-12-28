import { locale } from './language';

/** "Wednesday, December 30, 09:12" in the time zone of whoever is looking. */
export function moment(value: string): string {
  const text = new Intl.DateTimeFormat(locale(), {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(value)).replace(' at ', ', ').replace(' às ', ', ');
  return `${text[0]!.toUpperCase()}${text.slice(1)}`;
}

export function count(value: number): string {
  return value.toLocaleString(locale());
}
