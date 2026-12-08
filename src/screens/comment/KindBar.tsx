import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { ExclamationKindIcon } from "../../features/exclamation/ExclamationKindIcon";

type Props = {
  value: ExclamationKindId;
  onValueChange: (value: ExclamationKindId) => void;
  disabled: boolean;
};

export function KindBar({ value, onValueChange, disabled }: Props) {
  return (
    <RadioGroup<ExclamationKindId>
      aria-label="「！」の種類"
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      className="flex h-16 w-full items-center rounded-lg bg-neutral-800 px-6"
    >
      {EXCLAMATION_KINDS.map((kind) => (
        <div key={kind.id} className="flex min-w-0 flex-1 justify-center">
          <Radio.Root
            value={kind.id}
            aria-label={kind.name}
            className="flex h-14 w-36 max-w-full items-center justify-center rounded-lg border-3 border-transparent data-checked:border-primary data-disabled:opacity-50"
          >
            <ExclamationKindIcon kind={kind.id} className="h-10 w-auto" />
          </Radio.Root>
        </div>
      ))}
    </RadioGroup>
  );
}
