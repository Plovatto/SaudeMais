import { AssistantMark } from './AssistantMark';

export function AssistantIntro({ heading, intro }: { heading: string; intro: string }) {
  return (
    <div data-cascade className="flex flex-col gap-3">
      <AssistantMark className="size-12 shadow-[0_0_0_6px_color-mix(in_oklab,var(--role-soft)_45%,transparent)] [&_svg]:size-[22px]" />
      <div data-cascade className="flex flex-col gap-1">
        <h3 className="text-text text-[1.1875rem] font-[650] tracking-[-0.015em]">{heading}</h3>
        <p className="text-text-secondary text-sm leading-relaxed text-pretty">{intro}</p>
      </div>
    </div>
  );
}
