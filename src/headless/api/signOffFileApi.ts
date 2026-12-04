import { SIGN_OFF_FILE_TEXT } from '../utils/signOffFileConstants'
import { signOffFileUrl } from '../utils/signOffFile'
import type { SignOffFile, SignOffFileTarget } from '../utils/signOffFileTypes'
import type { ChatAttachmentFile } from './chatAttachmentUploadTypes'
import { sendRawFile, type RawFileUploadOptions } from './rawFileUpload'

/** Add a file of a person's own at a sign-off, sent as the raw request body. */
export function addSignOffFile(
  target: SignOffFileTarget,
  file: ChatAttachmentFile,
  options: RawFileUploadOptions,
): Promise<SignOffFile> {
  return sendRawFile<SignOffFile>(signOffFileUrl(target, file.name), file, options, {
    failed: SIGN_OFF_FILE_TEXT.failed,
    noUriSender: SIGN_OFF_FILE_TEXT.noUriSender,
  })
}
