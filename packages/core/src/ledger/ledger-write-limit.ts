/**
 * The most bytes one write of the file sink holds: one `FileHandle.write` call is one write(2), and
 * with O_APPEND it lands whole at the end of the file on a local file system (open(2)). 524,288 is
 * Node's own chunk for `writeFile` (`kWriteFileMaxChunkSize`, Node 26.13.1).
 */
export const ledgerWriteLimit = 524_288;
