import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { isNative } from "@/lib/platform";

/**
 * Helper that asks the native OS for a study-material file:
 *   - Take photo with camera
 *   - Pick image from gallery
 * The returned `File` is API-compatible with the existing web file input
 * so the rest of the PrepBuddy pipeline (OCR, PDF extraction) keeps working
 * with zero changes downstream.
 */
export type NativeSource = "camera" | "gallery";

export async function captureFromNative(source: NativeSource): Promise<File> {
  if (!isNative()) {
    throw new Error("Native capture is only available inside the mobile app.");
  }

  const photo = await Camera.getPhoto({
    quality: 92,
    allowEditing: false,
    resultType: CameraResultType.Uri,
    source: source === "camera" ? CameraSource.Camera : CameraSource.Photos,
    saveToGallery: false,
    correctOrientation: true,
    presentationStyle: "fullscreen",
    promptLabelHeader: "Add study material",
    promptLabelPhoto: "Pick from gallery",
    promptLabelPicture: "Take a photo",
  });

  const uri = photo.webPath ?? photo.path;
  if (!uri) throw new Error("Could not read the captured image.");

  const response = await fetch(uri);
  const blob = await response.blob();
  const ext = (photo.format || "jpeg").toLowerCase();
  const filename = `note-${Date.now()}.${ext}`;
  const mime = blob.type || `image/${ext}`;
  return new File([blob], filename, { type: mime });
}

/**
 * Save a generated PDF (Uint8Array) to the device's Documents folder so the
 * native Share sheet (or "Open with…") can act on it. Only used on mobile.
 */
export async function savePdfToDevice(bytes: Uint8Array, filename: string): Promise<string> {
  // Convert to base64 for Filesystem.writeFile
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunkSize)));
  }
  const base64 = btoa(binary);

  const result = await Filesystem.writeFile({
    path: filename,
    data: base64,
    directory: Directory.Documents,
    recursive: true,
  });
  return result.uri;
}
