import { SelectRow } from '@davydov-vyacheslav/widgets'
import { errorKey } from '../../api/problems'
import { Link } from '../../components/Link'
import { Row, Section } from '../../components/Section'
import { LANGUAGE_NAMES, LOCALES, useT, type Locale } from '../../i18n'
import { useSignOut } from '../identity/queries'
import { DataSection } from './DataSection'
import { useServerInfo, useUpdateSettings, type UserSettings } from './queries'
import { buttonClass } from '../../components/Section'

/** Where the source code of the app is published (the licence asks for a pointer to it). */
export const SOURCE_URL = 'https://github.com/davydov-vyacheslav/javanix-pinmap'

interface Props {
  name: string
  settings: UserSettings | undefined
  settingsError: unknown
}

export function SettingsPage({ name, settings, settingsError }: Props) {
  const t = useT()
  const update = useUpdateSettings()
  const info = useServerInfo()
  const { signOut, failed } = useSignOut()
  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <Link to="/" className="text-accent mb-2 flex min-h-11 items-center font-medium">
        {t('settings.back')}
      </Link>
      <h1 className="mb-4 text-2xl font-semibold">{t('settings.title')}</h1>
      <Section title={t('account.title')}>
        <Row>
          <span className="break-words">{name}</span>
          <button type="button" className={buttonClass} onClick={signOut}>
            {t('account.signOut')}
          </button>
        </Row>
        {failed && (
          <p role="alert" className="text-danger px-4 py-2">
            {t('account.signOutFailed')}
          </p>
        )}
      </Section>
      {settings ? (
        <Section title={t('prefs.title')}>
          <SelectRow
            label={t('prefs.language')}
            value={settings.locale}
            onChange={(v) => update.mutate({ locale: v as Locale })}
          >
            {LOCALES.map((l) => (
              <option key={l} value={l} lang={l}>
                {LANGUAGE_NAMES[l]}
              </option>
            ))}
          </SelectRow>
          {update.isError && (
            <p role="alert" className="text-danger px-4 py-2">
              {t(errorKey(update.error))}
            </p>
          )}
        </Section>
      ) : settingsError ? (
        <p role="alert" className="text-danger mb-6">
          {t(errorKey(settingsError))}
        </p>
      ) : null}
      <DataSection />
      <Section title={t('about.title')}>
        <Row>
          <span>{t('about.app')}</span>
          <span className="text-muted">{import.meta.env.VITE_APP_VERSION ?? 'dev'}</span>
        </Row>
        <Row>
          <span>{t('about.server')}</span>
          <span className="text-muted">{info.data?.version ?? t('about.unavailable')}</span>
        </Row>
        <Row>
          <span>{t('about.licence')}</span>
          <span className="text-muted">AGPL-3.0-or-later</span>
        </Row>
        <Row>
          <span>{t('about.source')}</span>
          {/* AGPL section 13: whoever uses the app over the network is told where its source is */}
          <a className="text-accent min-h-11 content-center font-medium break-all" href={SOURCE_URL} rel="noreferrer">
            {SOURCE_URL.replace('https://', '')}
          </a>
        </Row>
      </Section>
    </div>
  )
}
