import { useTranslation } from 'react-i18next';
import { AssistantMark } from '@components/assistant/AssistantMark';
import { bubble } from '@components/assistant/bubble-styles';
import { cx } from '@lib/cx';
import { featureMock, mockSurface } from '../mock-styles';

const message = 'py-2 text-[0.8125rem] leading-normal break-words';

export function AssistantMock() {
  const { t } = useTranslation('landing');
  return (
    <div data-lp-rise className={cx(featureMock, 'gap-3')}>
      <div className="flex items-center gap-2">
        <AssistantMark />
        <span className="text-sm font-semibold">{t('features.assistant.name')}</span>
      </div>
      <p className={cx(bubble.user, message, 'ms-10 self-end')}>{t('features.assistant.question')}</p>
      <div className="flex items-start gap-2">
        <AssistantMark className="mt-0.5" />
        <p className={cx(bubble.model, mockSurface, message, 'min-w-0')}>{t('features.assistant.answer')}</p>
      </div>
    </div>
  );
}
