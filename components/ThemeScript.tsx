import { themeInitScript } from '@/lib/theme';

export const ThemeScript = () => (
  <script
    dangerouslySetInnerHTML={{
      __html: themeInitScript,
    }}
  />
);
