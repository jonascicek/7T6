import api from '../lib/api'

export const MAX_IMAGE_SIZE = 45 * 1024 * 1024

export const uploadFileInChunks = async (file: File) => {
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const chunkSize = 4 * 1024 * 1024
  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize))
  let uploadedFilename = ''

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
    const form = new FormData()
    form.append('uploadId', uploadId)
    form.append('filename', file.name)
    form.append('chunkIndex', String(chunkIndex))
    form.append('totalChunks', String(totalChunks))
    form.append('chunk', file.slice(chunkIndex * chunkSize, (chunkIndex + 1) * chunkSize), file.name)
    const response = await api.post('/api/uploads/chunk', form)
    if (chunkIndex === totalChunks - 1) uploadedFilename = response.data?.filename || ''
  }

  if (!uploadedFilename) throw new Error(`Upload von ${file.name} konnte nicht abgeschlossen werden.`)
  return { filename: uploadedFilename, originalname: file.name }
}
