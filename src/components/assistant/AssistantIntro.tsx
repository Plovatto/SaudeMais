import { AssistantMark } from './AssistantMark';

export function AssistantIntro({ heading, intro }: { heading: string; intro: string }) {
  return (
    <div className="flex flex-col gap-3">
      <AssistantMark className="size-11 [&_svg]:size-[22px]" />
      <div className="flex flex-col gap-1">
        <h3 className="text-text text-[1.1875rem] font-[650] tracking-[-0.015em]">{heading}</h3>
        <p className="text-text-secondary text-sm leading-relaxed">{intro}</p>
      </div>
    </div>
  );
}
