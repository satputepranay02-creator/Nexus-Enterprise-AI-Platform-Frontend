// Checks an uploaded file's type and size.
export const uploadLimit = 10 * 1024 * 1024
export function validateFile(file: File) {
  if (!/\.(pdf|docx|txt)$/i.test(file.name)) return 'Choose a PDF, DOCX, or TXT file.'
  if (file.size === 0) return 'Choose a file that contains some content.'
  if (file.size > uploadLimit) return 'Choose a file smaller than 10 MB.'
  return ''
}
