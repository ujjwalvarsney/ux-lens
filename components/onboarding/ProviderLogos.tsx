import { ProviderType } from '@/lib/types';

interface ProviderLogoProps {
  provider: ProviderType;
  className?: string;
}

export function ProviderLogo({ provider, className = 'h-4 w-4' }: ProviderLogoProps) {
  switch (provider) {
    case 'gemini':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2c.4 5.2 4.8 9.6 10 10-5.2.4-9.6 4.8-10 10-.4-5.2-4.8-9.6-10-10 5.2-.4 9.6-4.8 10-10z" />
        </svg>
      );

    case 'groq':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 3a9 9 0 1 0 9 9h-9" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
          <path d="M16.5 7.5 19 5" />
        </svg>
      );

    case 'openrouter':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="5" cy="12" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="19" cy="6" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="19" cy="18" r="2.2" fill="currentColor" stroke="none" />
          <path d="M7.2 12H11c1.8 0 2.5-6 5.8-6" />
          <path d="M7.2 12H11c1.8 0 2.5 6 5.8 6" />
          <path d="m16.5 4 2.5 2-2.5 2" />
          <path d="m16.5 16 2.5 2-2.5 2" />
        </svg>
      );

    case 'ollama':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M7.5 8.5V4.5c0-.8.9-1.2 1.5-.7L11 5.5h2l2-1.7c.6-.5 1.5-.1 1.5.7v4" />
          <path d="M6.5 11.5c0-2.8 2.4-5 5.5-5s5.5 2.2 5.5 5v3.8c0 2.8-2.4 4.7-5.5 4.7s-5.5-1.9-5.5-4.7v-3.8z" />
          <circle cx="9.7" cy="11.8" r="1" fill="currentColor" stroke="none" />
          <circle cx="14.3" cy="11.8" r="1" fill="currentColor" stroke="none" />
          <path d="M10.5 15.2c.8.6 2.2.6 3 0" />
        </svg>
      );

    case 'openai':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 3.5a4.2 4.2 0 0 1 3.7 2.2l3.4 2a4.2 4.2 0 0 1 1.5 5.7 4.2 4.2 0 0 1-1.5 5.7l-3.4 2a4.2 4.2 0 0 1-7.4 0l-3.4-2a4.2 4.2 0 0 1-1.5-5.7 4.2 4.2 0 0 1 1.5-5.7l3.4-2A4.2 4.2 0 0 1 12 3.5z" />
          <polygon points="12,8.5 15.2,10.3 15.2,13.7 12,15.5 8.8,13.7 8.8,10.3" />
        </svg>
      );

    case 'anthropic':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M14.2 4h2.5L22 20h-2.6l-1.2-3.8h-4.6L12.4 20H9.8L14.2 4zm1.2 4.1-1.6 5.5h3.2l-1.6-5.5zM7.4 4h2.5L5.5 20H2.9L7.4 4z" />
        </svg>
      );
  }
}
