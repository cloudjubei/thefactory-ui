import type { SaveAppFile } from '../../headless/utils/appFilesTypes'
import { blobOfBase64, downloadBlob } from './fileBlob'

/**
 * Web's and desktop's save of an app's file: a download. A page is never told whether the person
 * then kept or cancelled it, so a download handed over counts as saved.
 */
export const saveAppFile: SaveAppFile = async (file) => {
  downloadBlob('blob' in file ? file.blob : blobOfBase64(file.base64, file.mediaType), file.name)
  return true
}
