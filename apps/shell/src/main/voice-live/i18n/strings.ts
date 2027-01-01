import { getUiLang } from '@genoffice/i18n'

const zh = {
  queued: '排队：{request}',
  sent: '交给 AI：{request}',
  done: '做完了：{request}',
  failed: '没做成：{request}',
  stopped: '已停下：{request}',
  notStarted: '聊天框没有开始处理“{request}”。请看看聊天框里是否选好了能用的模型。',
  question: 'AI 问：{question}',
  undone: '已撤销',
  redone: '已恢复',
  set_text_style: '改了文字样式',
  set_paragraph: '改了段落格式',
  replace_text: '替换了文字',
  delete_blocks: '删掉了段落',
  set_cells: '填了单元格',
  format_cells: '改了单元格格式',
  set_element_style: '改了文字样式',
  set_element_text: '改了文字',
  style_objects: '改了白板上的样式',
  set_object_text: '改了白板上的文字',
  move_objects: '移动了白板上的内容',
  delete_objects: '删掉了白板上的内容',
  add_note: '加了一张便签',
  approve: '等你同意：{question}',
  allowed: '你同意了',
  declined: '你没有同意，没有修改',
  undoAsk: '这一页后来可能又改过，撤销会连后来的修改一起去掉。请打开侧栏点选。',
  undoFailed: '没能撤销。请看聊天框里的说明。',
  nothingToUndo: '没有可以撤销的修改',
  nothingToRedo: '没有可以恢复的修改',
}

const en: Record<keyof typeof zh, string> = {
  queued: 'Queued: {request}',
  sent: 'Handed to the AI: {request}',
  done: 'Done: {request}',
  failed: 'Not done: {request}',
  stopped: 'Stopped: {request}',
  notStarted:
    'The chat panel did not start on "{request}". Check that a working model is selected there.',
  question: 'The AI asks: {question}',
  undone: 'Undone',
  redone: 'Redone',
  set_text_style: 'Changed the text style',
  set_paragraph: 'Changed the paragraph',
  replace_text: 'Replaced the text',
  delete_blocks: 'Deleted the paragraphs',
  set_cells: 'Filled in cells',
  format_cells: 'Formatted cells',
  set_element_style: 'Changed the text style',
  set_element_text: 'Changed the text',
  style_objects: 'Changed the look on the board',
  set_object_text: 'Changed the text on the board',
  move_objects: 'Moved things on the board',
  delete_objects: 'Deleted from the board',
  add_note: 'Added a note',
  approve: 'Waiting for your go-ahead: {question}',
  allowed: 'You agreed',
  declined: 'You did not agree, nothing was changed',
  undoAsk:
    'The page may have been edited since, and undoing removes those edits too. Choose in the side panel.',
  undoFailed: 'It could not be undone. See the chat panel.',
  nothingToUndo: 'There is nothing to undo',
  nothingToRedo: 'There is nothing to redo',
}

export function text(key: keyof typeof zh, values: Record<string, string> = {}): string {
  const line = (getUiLang().startsWith('zh') ? zh : en)[key]
  return line.replace(/\{(\w+)\}/g, (_all, name: string) => values[name] ?? '')
}
