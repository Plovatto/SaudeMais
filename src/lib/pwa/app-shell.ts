import { addressLanguage, LANGUAGE_PREFIX } from '../../config/site';

export const appShellPath = (pathname: string) => `${LANGUAGE_PREFIX[addressLanguage(pathname)]}/index.html`;
