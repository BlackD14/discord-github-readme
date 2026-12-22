<script lang="ts">
  import {
    BADGE_IDS,
    MAX_MANUAL_BADGES,
    badgeLabel,
    badgePreviewUrl,
    type BadgeId,
  } from "../lib/badges";

  interface Props {
    selected: BadgeId[];
    setSelected: (badges: BadgeId[]) => void;
  }

  const { selected, setSelected }: Props = $props();
  let search = $state("");
  let isOpen = $state(false);

  const filteredBadges = $derived(
    BADGE_IDS.filter((id) => {
      const query = search.trim().toLowerCase();
      return !query || id.includes(query) || badgeLabel(id).toLowerCase().includes(query);
    }),
  );

  function toggleBadge(id: BadgeId) {
    if (selected.includes(id)) {
      setSelected(selected.filter((badge) => badge !== id));
      return;
    }
    if (selected.length < MAX_MANUAL_BADGES) {
      setSelected([...selected, id]);
    }
  }

  function setIconStatus(event: Event, status: "loaded" | "error") {
    const image = event.currentTarget as HTMLImageElement;
    image.parentElement?.setAttribute("data-status", status);
  }
</script>

<details
  class="badge-picker panel-inset"
  ontoggle={(event) => (isOpen = (event.currentTarget as HTMLDetailsElement).open)}
>
  <summary>
    <span>
      <strong>Profile badges</strong>
      <small>Choose up to {MAX_MANUAL_BADGES} for the Standard card</small>
    </span>
    <span class="summary-meta">
      <span class="badge-count" aria-label={`${selected.length} badges selected`}>
        {selected.length}/{MAX_MANUAL_BADGES}
      </span>
      <span class="disclosure-mark" aria-hidden="true"></span>
    </span>
  </summary>

  {#if isOpen}
    <div class="picker-content">
      <label for="badge-search" class="search-label">Search badges</label>
      <input
        id="badge-search"
        class="field"
        type="search"
        placeholder="Nitro, HypeSquad, account age..."
        value={search}
        oninput={(event) => (search = (event.target as HTMLInputElement).value)}
      />

      <div class="selection-line" aria-live="polite">
        <span>{selected.length ? `${selected.length} selected` : "No manual badges selected"}</span>
        {#if selected.length}
          <button type="button" class="clear-button" onclick={() => setSelected([])}>Clear all</button>
        {/if}
      </div>

      <div class="badge-grid" role="group" aria-label="Available profile badges">
        {#each filteredBadges as id (id)}
          {@const isSelected = selected.includes(id)}
          {@const limitReached = selected.length >= MAX_MANUAL_BADGES && !isSelected}
          <button
            type="button"
            class:selected={isSelected}
            class="badge-option"
            aria-pressed={isSelected}
            disabled={limitReached}
            onclick={() => toggleBadge(id)}
          >
            <span class="badge-icon" data-status="loading" aria-hidden="true">
              <span class="loading-mark">•••</span>
              <span class="error-mark">!</span>
              <img
                src={badgePreviewUrl(id)}
                width="38"
                height="38"
                alt=""
                loading="lazy"
                onload={(event) => setIconStatus(event, "loaded")}
                onerror={(event) => setIconStatus(event, "error")}
              />
            </span>
            <span>{badgeLabel(id)}</span>
            {#if isSelected}<span class="selected-mark" aria-hidden="true">✓</span>{/if}
          </button>
        {:else}
          <p class="empty-result">No badges match “{search}”. Try another name.</p>
        {/each}
      </div>

      <p class="picker-note">
        Manual choices change the card presentation only. Discord does not verify ownership of these badges.
      </p>
    </div>
  {/if}
</details>

<style>
  .badge-picker { overflow: clip; }
  summary {
    min-height: 52px;
    padding: 10px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    cursor: pointer;
    list-style: none;
  }
  summary:hover { background: rgba(255, 255, 255, 0.025); }
  summary:active { background: rgba(255, 255, 255, 0.045); }
  summary::-webkit-details-marker { display: none; }
  summary:focus-visible {
    outline: 2px solid var(--color-brand-purple);
    outline-offset: -2px;
  }
  summary span:first-child { display: grid; gap: 2px; }
  summary strong { font-size: 14px; font-weight: 600; }
  summary small { color: var(--color-ink-dim); font-size: 12px; }
  .summary-meta { display: flex; align-items: center; gap: 10px; }
  .badge-count {
    min-width: 46px;
    padding: 5px 8px;
    border: 1px solid var(--color-line-hi);
    border-radius: 6px;
    color: var(--color-ink-dim);
    font: 500 12px var(--font-mono);
    text-align: center;
  }
  .disclosure-mark {
    width: 8px;
    height: 8px;
    border-right: 1.5px solid var(--color-ink-dim);
    border-bottom: 1.5px solid var(--color-ink-dim);
    transform: rotate(45deg) translateY(-2px);
    transition: transform 160ms ease;
  }
  details[open] .disclosure-mark { transform: rotate(225deg) translate(-1px, -1px); }
  .picker-content { border-top: 1px solid var(--color-line); padding: 12px; }
  .search-label {
    display: block;
    margin-bottom: 6px;
    color: var(--color-ink-dim);
    font-size: 12px;
    font-weight: 500;
  }
  .selection-line {
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--color-ink-dim);
    font-size: 12px;
  }
  .clear-button {
    min-height: 44px;
    padding: 0 8px;
    color: #d8cfff;
    cursor: pointer;
    border-radius: 5px;
  }
  .clear-button:hover { background: rgba(167, 139, 250, 0.12); }
  .clear-button:active { background: rgba(167, 139, 250, 0.2); }
  .clear-button:focus-visible { outline: 2px solid var(--color-brand-purple); outline-offset: 2px; }
  .badge-grid {
    max-height: 330px;
    overflow-y: auto;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 7px;
    padding: 2px;
    scrollbar-color: var(--color-line-hi) transparent;
  }
  .badge-option {
    position: relative;
    min-width: 0;
    min-height: 84px;
    padding: 8px 5px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border: 1px solid var(--color-line);
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.025);
    cursor: pointer;
    color: var(--color-ink-dim);
    font-size: 11px;
    line-height: 1.2;
    text-align: center;
  }
  .badge-option:hover:not(:disabled) { background: rgba(255, 255, 255, 0.06); border-color: var(--color-line-hi); }
  .badge-option:active:not(:disabled) { background: rgba(167, 139, 250, 0.18); }
  .badge-option:focus-visible { outline: 2px solid var(--color-brand-purple); outline-offset: 2px; }
  .badge-option.selected {
    border-color: rgba(167, 139, 250, 0.7);
    background: rgba(167, 139, 250, 0.13);
    color: var(--color-ink);
  }
  .badge-option:disabled { cursor: not-allowed; opacity: 0.38; }
  .badge-icon {
    position: relative;
    width: 38px;
    height: 38px;
    display: grid;
    place-items: center;
    color: var(--color-ink-mute);
    font: 500 10px var(--font-mono);
  }
  .badge-icon img { position: absolute; inset: 0; object-fit: contain; }
  .badge-icon[data-status="loading"] img { opacity: 0; }
  .badge-icon[data-status="loaded"] :is(.loading-mark, .error-mark) { display: none; }
  .badge-icon[data-status="error"] :is(img, .loading-mark) { display: none; }
  .error-mark { display: none; font-size: 16px; }
  .badge-icon[data-status="error"] .error-mark { display: inline; }
  .selected-mark {
    position: absolute;
    top: 5px;
    right: 6px;
    color: #d8cfff;
    font-size: 12px;
    font-weight: 700;
  }
  .empty-result { grid-column: 1 / -1; padding: 24px 8px; color: var(--color-ink-dim); font-size: 13px; text-align: center; }
  .picker-note { margin-top: 10px; color: var(--color-ink-dim); font-size: 11px; line-height: 1.5; }
  @media (max-width: 420px) {
    .badge-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (prefers-reduced-motion: reduce) {
    .disclosure-mark { transition: none; }
  }
</style>
