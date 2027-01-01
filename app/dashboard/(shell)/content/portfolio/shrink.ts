const ENOUGH = 700 * 1024;
const WIDEST = 2000;

/** A smaller WebP copy of a big picture, made in the browser, so several fit in
 * one upload. The server still checks and compresses whatever arrives. */
export async function shrink(file: File): Promise<File> {
  if (file.size <= ENOUGH) return file;
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, WIDEST / picture.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.86));
    return blob && blob.size < file.size ? new File([blob], "picture.webp", { type: blob.type }) : file;
  } catch {
    return file; // not a picture the browser can open: the server says so
  }
}
