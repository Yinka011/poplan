export function hasProductPhoto(file: File | null, photoUrl: string): boolean {
  return file !== null || photoUrl.trim().length > 0;
}
