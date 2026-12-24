# mistri, name by name

`@mistriwork/ui` exports 256 components. 182 are here by the same name, 69 by another name or as part of a bigger one, and 5 are not
needed. What works otherwise, or less, is in [status.md](status.md).

## By another name

| mistri | Here | |
| --- | --- | --- |
| `AccordionTrigger` | `accordion` | its heads |
| `AccountSettingsView` | `account_settings` |  |
| `ActivityTimeline` | `activity_feed` |  |
| `AiAssistantPanel` | `assistant_panel` |  |
| `AiAssistantSurface` | `assistant_surface` |  |
| `AiModeSwitcher` | `mode_switcher` |  |
| `AiPromptComposer` | `composer` |  |
| `AiProposalCard` | `proposal_card` |  |
| `AiReasoning` | `reasoning` |  |
| `Alert` | `callout` |  |
| `CardDescription` | `card_head` |  |
| `CardFooter` | `card_foot` |  |
| `CardGridView` | `card_grid` |  |
| `CardHeader` | `card_head` |  |
| `CardTitle` | `card_head` |  |
| `Cluster` | `grid` | as many columns as there is room for |
| `CsvImportWizard` | `csv_wizard` |  |
| `DaysDay` | `days_item` |  |
| `DescriptionList` | `facts` |  |
| `DropGroup` | `drop_menu` | a head among its entries |
| `DropItem` | `drop_menu` | an entry |
| `DropSeparator` | `drop_menu` | a line among its entries |
| `Dropdown` | `select` |  |
| `Editable` | `editable_group` | and `editable` |
| `EditableInput` | `editable_field` |  |
| `EditableValue` | `editable_item` |  |
| `FormattedValue` | `value` |  |
| `InviteAcceptCard` | `invite_card` |  |
| `LineItemsEditor` | `line_items` |  |
| `MultiDropdown` | `multi_select` |  |
| `OAuthConsentCard` | `consent_card` |  |
| `OnboardingChecklist` | `checklist` |  |
| `PickBack` | `pick_pane` | any button that sends `PickEvent.Back` |
| `PickList` | `pick` |  |
| `PickOption` | `pick_item` |  |
| `PickPane` | `pick_pane` |  |
| `Presence` | `active_peers` |  |
| `ProposalReviewList` | `proposal_review` |  |
| `RadioItem` | `radio_group` | its options |
| `ResizableHandle` | `resizable` | its lines |
| `ResourceScheduleBoard` | `schedule_board` |  |
| `ReviewQueueView` | `review_queue` |  |
| `Row` | `flow` | or a row of the toolkit |
| `Scrub` | `scrub_group` | and `scrub` |
| `ScrubTrack` | `scrub` |  |
| `Sortable` | `sortable_group` | and `sortable` |
| `SortableHandle` | `sortable_handle` |  |
| `SortableItem` | `sortable_item` |  |
| `Spans` | `spans_group` | and `spans` |
| `SpansAxis` | `spans_track` | drawn by the app, at `SpansGroup.along` |
| `SpansNow` | `spans_track` | drawn by the app, at `SpansGroup.along` |
| `SpansRegion` | `spans_group` | its walls |
| `SpansSpan` | `spans_item` |  |
| `SpansTrack` | `spans_track` |  |
| `SplitLayout` | `split` |  |
| `Stack` | `flow` | or a column of the toolkit |
| `TagInput` | `token_input` |  |
| `Toaster` | `toast_region` |  |
| `ToggleGroupItem` | `toggle_group` | its options |
| `Transfer` | `transfer_group` | and `transfer` |
| `TransferHandle` | `transfer_handle` |  |
| `TransferItem` | `transfer_item` |  |
| `TransferList` | `transfer_list` |  |
| `Turns` | `turns_group` | and `turns` |
| `TurnsName` | `turns` |  |
| `TurnsSkip` | `turns` | the button sends what `TurnsGroup.go` gives |
| `Widths` | `widths_group` | and `widths` |
| `WidthsColumn` | `widths_item` |  |
| `WidthsHandle` | `widths_item` | its edge |

## Not needed

`ComponentStyleScope`, `InCardContext`, `UiKitProvider` and `UiSurfaceSeamContext` hand styles and wiring down a React tree; here every
component is given its `Theme`. `VisuallyHidden` holds words for screen readers only; here a node is described with `v.describe`.

## By the same name

`accordion`, `action_bar`, `ai_badge`, `alert_dialog`, `app_shell`, `area_chart`, `attachment_list`, `autocomplete`, `avatar`,
`avatar_group`, `badge`, `bar_chart`, `beside`, `box`, `breadcrumbs`, `breakdown_list`, `bulk_action_bar`, `button`,
`button_link`, `calendar_grid`, `calendar_view`, `callout`, `card`, `card_body`, `carousel`, `check_cards`, `checkbox`,
`checkbox_group`, `chip`, `choice_cards`, `code`, `code_editor`, `collapsible`, `color_picker`, `columns`, `combobox`,
`command_box`, `command_palette`, `comment_composer`, `composed_chart`, `consent`, `container`, `context_menu`, `copy_field`,
`counted_label`, `data_table`, `date_field`, `date_picker`, `date_time_picker`, `days`, `decision_chip`, `deck_stage`,
`discussion`, `donut_chart`, `draft_wizard`, `drawer`, `drop_menu`, `dropdown_menu`, `empty_state`, `entity_picker`, `eyebrow`,
`field`, `figure`, `file_dropzone`, `file_field`, `file_lightbox`, `filter_bar`, `form_actions`, `form_columns`, `form_section`,
`funnel_chart`, `funnel_steps`, `gantt_view`, `ghost_trigger`, `grid`, `heading`, `heatmap_matrix`, `help_tip`, `highlight_match`,
`icon`, `icon_button`, `icon_rows`, `image_cropper`, `input`, `item_list`, `item_row`, `json_editor`, `json_view`, `kanban_board`,
`kbd`, `key_value_editor`, `kpi_strip`, `label`, `line_chart`, `link_ended_card`, `listbox`, `masked_field`, `media_card`,
`media_gallery`, `menubar`, `meter`, `mini_bars`, `modal`, `money_field`, `multi_select`, `navigation_group`, `navigation_menu`,
`number_input`, `otp_input`, `page_head`, `page_header`, `pagination`, `password_input`, `person`, `photo_mosaic`, `photo_tiles`,
`pick`, `plan_review`, `popover`, `preferences_panel`, `progress_bar`, `progress_summary`, `provenance_bar`, `radar_chart`,
`radial_gauge`, `radio_group`, `range_grid`, `range_slider`, `rating`, `record_quick_view`, `resizable`, `review_list`,
`scatter_chart`, `scope_choice`, `scroll_area`, `segmented_control`, `select`, `sensitive_field`, `separator`, `shortcut_key`,
`shortcuts_modal`, `sidebar`, `sign_in_card`, `skeleton`, `skeleton_card`, `skeleton_text`, `slider`, `sparkline`, `split_view`,
`spotlight_tour`, `stacked_bar_chart`, `stat_card`, `status_dot`, `step_header`, `stepper`, `switch_`, `tabs`, `text`,
`text_area`, `text_field`, `time_input`, `toggle`, `toggle_group`, `token_input`, `tone_mark`, `toolbar`, `toolbar_button`,
`toolbar_link`, `tooltip`, `top_bar`, `tree_select`, `tree_view`, `trigger_menu`, `typeahead`, `undo_redo_bar`, `valid_mark`,
`view_switcher`, `waiting`, `waterfall_view`, `why_not`, `workspace_split`, `yes_no`.
