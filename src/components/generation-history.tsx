import {
	createEffect,
	createRenderEffect,
	createSignal,
	createUniqueId,
	on,
	Show,
} from "solid-js";
import {
	createNumericDraft,
	isIntegerInRange,
} from "../hooks/create-numeric-draft";

interface GenerationHistoryProps {
	generation: number;
	latestGeneration: number;
	onSelect: (generation: number) => void;
	onShowLatest: () => void;
}

export function GenerationHistory(props: GenerationHistoryProps) {
	const id = createUniqueId();
	const isViewingHistory = () => props.generation < props.latestGeneration;
	const field = createNumericDraft({
		value: () => props.generation,
		validate: (value) => isIntegerInRange(value, 0, props.latestGeneration),
		onCommit: (value) => props.onSelect(value),
		sync: false,
	});
	const { draft, setDraft, invalid: invalidDraft } = field;
	const [isEditing, setIsEditing] = createSignal(false);
	const cancelDraft = () => {
		setIsEditing(false);
		field.cancel();
	};
	createEffect(
		on(
			() => [props.generation, props.latestGeneration],
			() => {
				if (!isEditing() || props.latestGeneration === 0) cancelDraft();
			},
		),
	);
	const commitDraft = () => {
		setIsEditing(false);
		field.commit();
	};
	const selectGeneration = (input: HTMLInputElement) => {
		const value = input.valueAsNumber;
		if (!Number.isFinite(value)) return;
		const generation = Math.max(
			0,
			Math.min(props.latestGeneration, Math.round(value)),
		);
		setIsEditing(false);
		props.onSelect(generation);
		setDraft(String(generation));
	};
	return (
		<section
			class="generation-history"
			aria-label="世代の履歴"
			data-viewing-history={isViewingHistory()}
		>
			<div class="generation-controls">
				<label class="generation-selection" for={`${id}-generation`}>
					<span>表示世代</span>
					<input
						id={`${id}-generation`}
						type="number"
						inputmode="numeric"
						min={0}
						max={props.latestGeneration}
						step={1}
						value={draft()}
						disabled={props.latestGeneration === 0}
						aria-invalid={invalidDraft()}
						aria-describedby={
							invalidDraft() ? `${id}-help ${id}-error` : `${id}-help`
						}
						onFocus={() => setIsEditing(true)}
						onInput={(event) => {
							setIsEditing(true);
							setDraft(event.currentTarget.value);
						}}
						onBlur={commitDraft}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								event.preventDefault();
								commitDraft();
							}
							if (event.key === "Escape") cancelDraft();
						}}
					/>
				</label>
				<input
					ref={(input) => {
						createRenderEffect(() => {
							// Update the bound first so the browser cannot clamp a new generation to the old maximum.
							const max = String(props.latestGeneration);
							const value = String(props.generation);
							if (input.max !== max) input.max = max;
							if (input.value !== value) input.value = value;
						});
					}}
					class="generation-range"
					type="range"
					min={0}
					step={1}
					disabled={props.latestGeneration === 0}
					aria-label="表示世代のスライダー"
					aria-describedby={`${id}-help`}
					aria-valuetext={`第${props.generation}世代、最新は第${props.latestGeneration}世代`}
					onInput={(event) => selectGeneration(event.currentTarget)}
				/>
				<Show when={props.latestGeneration > 0}>
					<div class="generation-actions">
						<span class="generation-latest">
							最新 第{props.latestGeneration}世代
						</span>
						<button
							type="button"
							class="btn btn-text generation-return"
							disabled={!isViewingHistory()}
							style={{ visibility: isViewingHistory() ? undefined : "hidden" }}
							onClick={() => {
								props.onShowLatest();
								cancelDraft();
							}}
						>
							最新に戻る
						</button>
					</div>
				</Show>
			</div>
			<Show when={invalidDraft()}>
				<p class="field-error" id={`${id}-error`}>
					0〜{props.latestGeneration}の整数を入力してください。
				</p>
			</Show>
			<p id={`${id}-help`} hidden>
				世代を選ぶと一時停止し、その世代の分布と評価値を表示します。
			</p>
		</section>
	);
}
