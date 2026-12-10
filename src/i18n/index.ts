import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import it from './locales/it.json'
import es from './locales/es.json'
import fr from './locales/fr.json'
import de from './locales/de.json'
import pt from './locales/pt.json'
import ar from './locales/ar.json'
import zh from './locales/zh.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import ru from './locales/ru.json'
import ca from './locales/ca.json'

const STORAGE_KEY = 'mbc-locale'

function detectLocale(): string {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) return saved
  const lang = navigator.language.split('-')[0] ?? 'en'
  const supported = ['en','it','es','fr','de','pt','ar','zh','ja','ko','ru','ca']
  return supported.includes(lang) ? lang : 'en'
}

export const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: 'en',
  messages: { en, it, es, fr, de, pt, ar, zh, ja, ko, ru, ca },
})

export function setLocale(lang: string) {
  (i18n.global.locale as any).value = lang
  localStorage.setItem(STORAGE_KEY, lang)
}

export const SUPPORTED_LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'it', label: 'Italiano' },
  { code: 'es', label: 'Espanol' },
  { code: 'fr', label: 'Francais' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Portugues' },
  { code: 'ar', label: 'العربية' },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'ru', label: 'Русский' },
  { code: 'ca', label: 'Catala' },
]
