import { Fragment, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { AssistantMark } from '@components/assistant/AssistantMark';
import { bubble } from '@components/assistant/bubble-styles';
import { TypingIndicator } from '@components/assistant/TypingIndicator';
import { cx } from '@lib/cx';
import { mockSurface } from '../mock-styles';
import { DemoFrame } from './DemoFrame';
import { cycleSteps, useDemoFrame, type DemoProps } from './useDemoFrame';

const STEPS = cycleSteps([600, 800, 900]);

const FRAME = { question: 1, typing: 2, answer: 3 } as const;

const message = 'py-2 text-[0.8125rem] leading-relaxed break-words';

const modelBubble = cx(bubble.model, mockSurface);

export function AssistantDemo({ playing }: DemoProps) {
  const { t } = useTranslation('landing');
  const { frame, lap } = useDemoFrame(STEPS, playing);
  const words = t('features.assistant.answer').split(' ');
  return (
    <DemoFrame lap={lap} className="gap-3 p-4">
      <div className="flex items-center gap-2">
        <AssistantMark />
        <span className="text-sm font-semibold">{t('features.assistant.name')}</span>
      </div>
      <ul className="flex flex-col gap-3">
        {frame >= FRAME.question && (
          <li data-lp-enter className="flex justify-end ps-10">
            <p className={cx(bubble.user, message)}>{t('features.assistant.question')}</p>
          </li>
        )}
        {frame === FRAME.typing && (
          <li>
            <TypingIndicator bubbleClassName={modelBubble} />
          </li>
        )}
        {frame >= FRAME.answer && (
          <li className="flex items-start gap-2">
            <AssistantMark className="mt-0.5" />
            <p className={cx(modelBubble, message, 'min-w-0')}>
              {words.map((word, index) => (
                <Fragment key={`${index}-${word}`}>
                  {index > 0 && ' '}
                  <span
                    data-lp-enter="word"
                    className="inline-block"
                    style={{ '--lp-n': index } as CSSProperties}
                  >
                    {word}
                  </span>
                </Fragment>
              ))}
            </p>
          </li>
        )}
      </ul>
    </DemoFrame>
  );
}
