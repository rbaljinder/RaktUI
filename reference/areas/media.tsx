import { useEffect, useRef, type ReactNode } from 'react';
import { AttachmentList, MediaGallery, PhotoMosaic, type AttachmentListProps, type MediaGalleryItem, type PhotoMosaicTile } from 'mistri/packages/ui/src/views/MediaViews.tsx';
import { FileLightbox, type AttachmentItem, type FileLightboxProps } from 'mistri/packages/ui/src/views/MediaLightbox.tsx';
import { SafeMediaPreview, type MediaArtworkVariant } from 'mistri/packages/ui/src/views/mediaShared.tsx';
import site from '../../assets/samples/site.bmp?url';
import { area, cell, live, prose, type Cell, type PartSpec } from '../lib/area.ts';

/* The look at rest: a dialog takes the focus, and a browser rings it when nobody has touched the page yet. */
type Acts = (find: (sel: string, words?: string) => HTMLElement) => void;
function After({ act, children }: { act?: Acts; children: ReactNode }) {
  const acting = useRef(act);
  useEffect(() => {
    const find = (sel: string, words?: string) => [...document.querySelectorAll<HTMLElement>(sel)].find((el) => !words || el.textContent === words)!;
    const steps = [() => acting.current?.(find), () => (document.activeElement as HTMLElement | null)?.blur()];
    const timers = steps.map((step, i) => setTimeout(step, 60 + i * 200));
    return () => timers.forEach(clearTimeout);
  }, []);
  return <>{children}</>;
}

const none = () => {};
const SQL = `-- Hours booked per crew, this week
select crew, sum(minutes) / 60.0 as hours
from timesheet
where day >= date '2026-09-14'

group by crew
order by hours desc;`;
const FILES: AttachmentItem[] = [
  { id: 'f1', name: 'subcontract-roofing-signed.pdf', size: 1843200, uploadedBy: 'Ada Lovelace', uploadedAt: 'Sep 14, 2026', checksum: '9f2c…41ab', mimeType: 'application/pdf' },
  { id: 'f2', name: 'hours-by-crew.sql', size: 214, uploadedBy: 'Grace Hopper', uploadedAt: 'yesterday', codePreview: SQL },
  { id: 'f3', name: 'site-from-gate-b.jpg', size: '412 KB', uploadedBy: 'Alan Turing', previewUrl: site, dimensions: '240 × 160', caption: 'Gate B at dusk, before the pour' },
  { id: 'f4', name: 'sensor-export.csv', size: 1048576 * 12.5, uploadedAt: 'Sep 2, 2026' },
  { id: 'f5', name: 'config.json', size: '1536' },
  { id: 'f6', name: 'floor-plan.svg', size: 88064, uploadedBy: 'Radia Perlman' },
  { id: 'f7', name: 'deploy.yaml', size: 0 },
  { id: 'f8', name: 'minutes of the meeting', size: '' },
];
const List = (props: AttachmentListProps) => <AttachmentList items={FILES} disableLightbox {...props} />;

const TILES: PhotoMosaicTile[] = [
  { id: 'p1', title: 'North slab', caption: 'Formwork stripped and curing, seen from the crane', artworkVariant: 1 },
  { id: 'p2', title: 'Gate B at dusk', src: site },
  { id: 'p3', title: 'Steel frame' },
  { id: 'p4', title: 'Plant room' },
];
const Mosaic = ({ n }: { n: number }) => <PhotoMosaic tiles={TILES.slice(0, n)} disableLightbox />;

const SHOTS: MediaGalleryItem[] = [
  { id: 'g1', title: 'Schema planes', category: 'Drawings', caption: 'How the three slabs sit over each other, from the structural engineer.', dimensions: '1920 × 1280', size: '2.4 MB' },
  { id: 'g2', title: 'Noise survey', category: 'Surveys', caption: 'Contours of the night measurement around the generator, taken on three evenings in a row by two teams with calibrated meters.', dimensions: '1600 × 1066' },
  { id: 'g3', title: 'Pour temperatures', category: 'Surveys', size: '640 KB' },
  { id: 'g4', title: 'Gate B at dusk, before the concrete pour', category: 'Photos', src: site, dimensions: '240 × 160', size: '113 KB' },
  { id: 'g5', title: 'Network plan', category: 'Drawings' },
  { id: 'g6', title: 'Ledger' },
];

const Box = ({ act, ...props }: Partial<FileLightboxProps> & { act?: Acts }) => (
  <After act={act}><FileLightbox open onOpenChange={none} items={FILES} onDownload={none} {...props} /></After>
);
/* The lightbox names no width of its own, and in a plain dialog's its header does not fit a picture's tools: the caller's
   class gives it one. */
const Wide = (props: Partial<FileLightboxProps> & { act?: Acts }) => (
  <><style>{'.wide-box { width: 54rem !important; }'}</style><Box className="wide-box" {...props} /></>
);
const solo = (id: string, node: Cell['node'], w = 1000, h = 860): Cell => cell(id, w, h, node, true);
const art = (n: number) => FILES.map((f) => (f.id === 'f6' ? { ...f, artworkVariant: n as MediaArtworkVariant } : f));
const at = (el: HTMLElement, x: number, y: number) => {
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + x, clientY: r.top + y }));
};

const ART = ['art-bg', 'art-grid line', 'art-plane-subtle', 'art-plane-mid', 'art-plane-accent', 'art-stroke-muted', 'art-stroke-strong line', 'art-axis', 'art-curve-accent', 'art-bar-neutral', 'art-bar-accent', 'art-node-accent', 'art-node-ink', 'art-node-secondary'];
const KINDS = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'];
const files = '[data-cell=files] ';
const grid = '[data-cell=files-grid] ';
const gal = '[data-cell=gallery] ';
const parts: Record<string, string | PartSpec> = {
  ...Object.fromEntries(ART.map((name) => [name.replace(/ .*/, '').replace(/-/g, '_').toUpperCase(), `[data-cell=art] .nx-${name}`])),

  FILES: `${files}.nx-attachments`,
  FILES_BAR: `${files}.nx-attachments-bar`,
  FILES_HEADING: `${files}.nx-attachments-heading`,
  FILES_TITLE: `${files}h4.nx-attachments-title`,
  FILES_NAMELESS: '[data-cell=files-plain] span.nx-attachments-title',
  FILES_SWITCH: `${files}.nx-attachments-view-switch`,
  FILES_EMPTY: '[data-cell=files-empty] .nx-attachments-empty',
  FILES_LIST: `${files}.nx-attachments-items`,
  FILES_GRID: `${grid}.nx-attachments-items`,
  FILE_ROW: live(`${files}.nx-attachment-card:nth-child(2)`),
  FILE_ROW_FIRST: live(`${files}.nx-attachment-card:nth-child(1)`),
  FILE_CARD: live(`${grid}.nx-attachment-card`),
  FILE_TRIGGER: live(`${files}.nx-attachment-trigger`),
  FILE_TRIGGER_CARD: live(`${grid}.nx-attachment-trigger`),
  FILE_THUMB: `${grid}.nx-attachment-thumb`,
  ...Object.fromEntries(KINDS.map((tone) => [`FILE_BADGE_${tone.toUpperCase()}`, `${files}.nx-attachment-badge[data-tone=${tone}]`])),
  FILE_BADGE_GLYPH: `${files}.nx-attachment-badge svg`,
  FILE_BADGE_CODE: `${files}.nx-attachment-badge-code`,
  FILE_COPY: `${files}.nx-attachment-copy`,
  FILE_NAMES: `${grid}.nx-attachment-name-row`,
  FILE_NAME: `${files}.nx-attachment-name`,
  FILE_EXT: `${grid}.nx-attachment-inline-ext`,
  FILE_SUB: prose(`${files}.nx-attachment-sub`),
  FILE_ACTIONS: `${files}.nx-attachment-actions`,

  MOSAIC: '[data-cell=mosaic-4] .nx-photo-mosaic',
  MOSAIC_TILE: live('[data-cell=mosaic-4] .nx-mosaic-tile'),
  MOSAIC_OVERLAY: '[data-cell=mosaic-4] .nx-mosaic-overlay',
  MOSAIC_COPY: '[data-cell=mosaic-4] .nx-mosaic-copy',
  MOSAIC_TITLE: prose('[data-cell=mosaic-4] .nx-mosaic-title'),
  MOSAIC_CAPTION: '[data-cell=mosaic-4] .nx-mosaic-caption',
  MOSAIC_EXPAND: live('[data-cell=mosaic-4] .nx-mosaic-expand', { on: '[data-cell=mosaic-4] .nx-mosaic-tile' }),
  MOSAIC_GLYPH: '[data-cell=mosaic-4] .nx-mosaic-expand svg',

  GALLERY: `${gal}.nx-media-gallery`,
  GALLERY_FILTERS: `${gal}.nx-gallery-filters`,
  GALLERY_PILL: live(`${gal}.nx-gallery-filter-pill:not([data-active])`),
  GALLERY_PILL_ON: live(`${gal}.nx-gallery-filter-pill[data-active]`),
  GALLERY_COUNT: `${gal}.nx-gallery-filter-pill:not([data-active]) .nx-gallery-filter-count`,
  GALLERY_COUNT_ON: `${gal}.nx-gallery-filter-pill[data-active] .nx-gallery-filter-count`,
  GALLERY_GRID: `${gal}.nx-gallery-grid`,
  GALLERY_CARD: live(`${gal}.nx-gallery-card`),
  GALLERY_STAGE: `${gal}.nx-gallery-card-stage`,
  GALLERY_ZOOM: live(`${gal}.nx-gallery-card-zoom`, { on: `${gal}.nx-gallery-card` }),
  GALLERY_ZOOM_GLYPH: `${gal}.nx-gallery-card-zoom svg`,
  GALLERY_BODY: `${gal}.nx-gallery-card-body`,
  GALLERY_HEAD: `${gal}.nx-gallery-card-head`,
  GALLERY_TITLE: `${gal}.nx-gallery-card-title`,
  GALLERY_CAT: `${gal}.nx-gallery-card-cat`,
  GALLERY_CAPTION: `${gal}.nx-gallery-card-caption`,
  GALLERY_META: `${gal}.nx-gallery-card-meta`,

  BOX: '.wide-box',
  BOX_FULL: '.narrow.nx-lightbox-dialog',
  BOX_HEAD: '.nx-lightbox-header',
  BOX_INFO: '.nx-lightbox-file-info',
  BOX_KIND: '.nx-lightbox-kind-pill',
  BOX_TITLES: '.nx-lightbox-titles',
  BOX_TITLE: '.nx-lightbox-title',
  BOX_META: prose('.nx-lightbox-meta'),
  BOX_TOOLS: '.nx-lightbox-toolbar-actions',
  BOX_TOOL: live('.nx-lightbox-tool-btn'),
  BOX_COUNT: '.nx-lightbox-counter',
  BOX_CLOSE: live('.nx-lightbox-close'),
  BOX_FILTERS: '.nx-lightbox-filters',
  BOX_FILTER: '.nx-lightbox-filter-control',
  BOX_FILTER_WORD: '.nx-lightbox-filter-control span',
  BOX_RANGE: live('.nx-lightbox-filter-control input'),
  BOX_STAGE: '.nx-lightbox-stage',
  BOX_VIEW: '.nx-lightbox-viewport',
  BOX_GRID: '.nx-lightbox-compare-grid',
  BOX_FIGURE: '.nx-lightbox-figure',
  BOX_CANVAS: '.nx-lightbox-canvas',
  BOX_CAPTION: prose('.nx-lightbox-caption'),
  BOX_RULE: '.nx-lightbox-ruler-line',
  BOX_RULE_DOT: '.nx-lightbox-ruler-dot',
  BOX_READOUT: '.nx-lightbox-ruler-readout',
  BOX_PREV: live('.nx-lightbox-nav-prev'),
  BOX_NEXT: live('.nx-lightbox-nav-next'),
  BOX_CODE: '.nx-lightbox-code-box',
  BOX_PRE: '.nx-lightbox-pre',
  BOX_LINE: '.nx-lightbox-code-line',
  BOX_LINE_NO: '.nx-lightbox-line-no',
  BOX_LINE_TEXT: '.nx-lightbox-line-text',
  BOX_SHEET: '.nx-lightbox-doc-sheet',
  BOX_DOC: '.nx-lightbox-doc-icon',
  BOX_DOC_CODE: '.nx-lightbox-doc-icon span',
  BOX_DOC_NAME: prose('.nx-lightbox-doc-name'),
  BOX_DOC_WORDS: prose('.nx-lightbox-doc-desc'),
  BOX_FACTS: '.nx-lightbox-doc-facts',
  BOX_FACT: prose('.nx-lightbox-doc-facts dt'),
  BOX_FACT_VALUE: prose('.nx-lightbox-doc-facts dd'),
  BOX_FACT_MONO: prose('.nx-lightbox-doc-facts dd.nx-lightbox-mono'),
  BOX_STRIP: '.nx-lightbox-strip',
  BOX_ITEM: live('.nx-lightbox-strip-item:not([data-active])'),
  BOX_ITEM_ON: live('.nx-lightbox-strip-item[data-active]'),
  BOX_TAG: '.nx-lightbox-strip-item:not([data-active]) .nx-lightbox-strip-tag',
  BOX_TAG_ON: '.nx-lightbox-strip-item[data-active] .nx-lightbox-strip-tag',
};

export default area({
  name: 'media',
  cells: [
    cell('art', 792, 344, (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 240px)', gap: 24 }}>
        {([1, 2, 3, 4, 5, 6] as const).map((n) => <div key={n} style={{ height: 160 }}><SafeMediaPreview alt={`Motif ${n}`} variant={n} /></div>)}
      </div>
    )),
    cell('files', 620, 560, <List title="Site documents" />),
    cell('files-grid', 800, 700, <List title="Site documents" defaultLayout="grid" />),
    cell('files-plain', 420, 200, <List items={FILES.slice(0, 2)} />),
    cell('files-bare', 420, 160, <List items={FILES.slice(2, 4)} showLayoutToggle={false} />),
    cell('files-empty', 420, 130, <List items={[]} title="Site documents" />),
    ...[1, 2, 3, 4].map((n) => cell(`mosaic-${n}`, 640, 360, <Mosaic n={n} />)),
    cell('mosaic-empty', 420, 90, <Mosaic n={0} />),
    cell('gallery', 760, 660, <MediaGallery items={SHOTS} disableLightbox />),
    cell('gallery-2', 640, 320, <MediaGallery items={SHOTS.slice(0, 2)} columns={2} showFilters={false} disableLightbox />),
    cell('gallery-4', 800, 280, <MediaGallery items={SHOTS.slice(0, 4)} columns={4} showFilters={false} disableLightbox />),
    cell('gallery-empty', 420, 90, <MediaGallery disableLightbox />),
    solo('view', <Wide items={art(4)} activeIndex={5} />),
    solo('view-picture', <Wide activeIndex={2} />),
    solo('view-code', <Box activeIndex={1} />, 760, 560),
    solo('view-file', <Box activeIndex={0} />, 760, 560),
    solo('view-one', <Box items={[{ id: 'one', name: 'notes.txt', size: '4 KB' }]} onDownload={undefined} />, 760, 560),
    solo('view-filters', <Wide items={art(3)} activeIndex={5} act={(find) => { find('.nx-lightbox-tool-btn', 'Filters').click(); setTimeout(() => find('.nx-lightbox-tool-btn', 'Invert').click(), 60); }} />),
    solo('view-compare', <Wide items={art(5)} activeIndex={5} compareItem={FILES[2]} compareMode />),
    solo('view-zoomed', <Wide items={art(1)} activeIndex={5} act={(find) => {
      for (let i = 0; i < 4; i += 1) setTimeout(() => find('[aria-label="Zoom in"]').click(), i * 20);
      setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })), 100);
      setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' })), 130);
    }} />),
    solo('view-ruler', <Wide items={art(6)} activeIndex={5} act={(find) => {
      find('.nx-lightbox-tool-btn', 'Ruler').click();
      setTimeout(() => at(find('.nx-lightbox-canvas'), 96, 80), 40);
      setTimeout(() => at(find('.nx-lightbox-canvas'), 296, 230), 90);
    }} />),
    solo('view-low', <Wide items={art(2)} activeIndex={5} />, 1000, 420),
    solo('view-small', <Box className="narrow" activeIndex={0} />, 390, 640),
  ],
  parts,
});
