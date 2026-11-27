/** Maximum edge length (px) of a stored QR photo. */
const QR_PHOTO_MAX_SIZE = 2000;

/** JPEG quality (0–1) of a stored QR photo. */
const QR_PHOTO_QUALITY = 0.9;

/** Photo captured by the scanner, waiting to be attached to the next new client. */
let pendingScanPhoto = null;

/** Client id the file input is currently capturing a photo for. */
let photoTargetId = null;

/** Data URL of the photo currently shown in the photo dialog. */
let shownPhotoDataUrl = null;

/**
 * Calculates a size that fits into the max edge length while keeping the aspect ratio.
 * @param {number} width - Source width.
 * @param {number} height - Source height.
 * @returns {{width: number, height: number}} Scaled size.
 */
function calcScaledSize(width, height) {
  const scale = Math.min(1, QR_PHOTO_MAX_SIZE / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Extra margin around the QR code when cropping (share of the QR size per side). */
const QR_CROP_MARGIN = 0.15;

/**
 * Draws a region of an image source scaled onto a canvas and returns a compressed JPEG data URL.
 * @param {CanvasImageSource} source - Video, image or ImageBitmap.
 * @param {{x: number, y: number, width: number, height: number}} rect - Source region to keep.
 * @returns {string} JPEG data URL.
 * @throws {Error} If the region has no size or the canvas cannot be used.
 */
function compressToDataUrl(source, rect) {
  if (!rect.width || !rect.height) throw new Error("Bildquelle hat keine Grösse.");
  const { width, height } = calcScaledSize(rect.width, rect.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", QR_PHOTO_QUALITY);
}

/**
 * Expands a QR bounding box by a margin and clamps it to the frame.
 * Without a box the whole frame is returned.
 * @param {object|null} box - QR bounding box in source pixels.
 * @param {number} frameWidth - Source width.
 * @param {number} frameHeight - Source height.
 * @returns {{x: number, y: number, width: number, height: number}} Crop region.
 */
function getCropRect(box, frameWidth, frameHeight) {
  if (!box) return { x: 0, y: 0, width: frameWidth, height: frameHeight };
  const margin = Math.max(box.width, box.height) * QR_CROP_MARGIN;
  const x = Math.max(0, box.x - margin);
  const y = Math.max(0, box.y - margin);
  const right = Math.min(frameWidth, box.x + box.width + margin);
  const bottom = Math.min(frameHeight, box.y + box.height + margin);
  return { x, y, width: right - x, height: bottom - y };
}

/**
 * Captures the current scanner video frame (cropped to the QR code) as pending photo.
 * @param {HTMLVideoElement} video - Running scanner video.
 * @param {object|null} [box=null] - QR bounding box; null keeps the whole frame.
 * @returns {void}
 */
function captureScannerFrame(video, box = null) {
  try {
    const rect = getCropRect(box, video.videoWidth, video.videoHeight);
    pendingScanPhoto = compressToDataUrl(video, rect);
  } catch (err) {
    pendingScanPhoto = null;
    console.error("Scanner-Foto konnte nicht erstellt werden:", err);
  }
}

/**
 * Stores a QR photo for a client in the Realtime Database.
 * @param {string} clientId - Client id.
 * @param {string} dataUrl - JPEG data URL.
 * @returns {Promise<boolean>} True if saved successfully.
 */
async function saveQrPhoto(clientId, dataUrl) {
  try {
    await putData(`qrPhotos/${clientId}`, dataUrl);
    return true;
  } catch (err) {
    console.error("QR-Foto speichern fehlgeschlagen:", err);
    alert("Foto konnte nicht gespeichert werden (offline?).");
    return false;
  }
}

/**
 * Deletes the stored QR photo of a client.
 * @param {string} clientId - Client id.
 * @returns {Promise<void>}
 */
async function deleteQrPhoto(clientId) {
  try {
    await deleteData(`qrPhotos/${clientId}`);
  } catch (err) {
    console.error("QR-Foto löschen fehlgeschlagen:", err);
  }
}

/**
 * Attaches the pending scanner photo to a newly created client, if there is one.
 * @param {object} client - Newly created client (with id).
 * @returns {Promise<void>}
 */
async function attachPendingPhoto(client) {
  if (!pendingScanPhoto) return;
  const dataUrl = pendingScanPhoto;
  pendingScanPhoto = null;
  if (await saveQrPhoto(client.id, dataUrl)) {
    client.hasQrPhoto = true;
    updateAllViewsAndSave();
  }
}

/**
 * Finds a client by id in all visible lists.
 * @param {string} clientId - Client id.
 * @returns {object|undefined} The client or undefined.
 */
function findClientById(clientId) {
  const lists = [notPayingClients, paymentCompleteClients, trashClients, archivClients];
  return lists.flat().find((client) => client.id === clientId);
}

/**
 * Opens the device camera / file picker to take a QR photo for a client.
 * @param {string} clientId - Client id.
 * @returns {void}
 */
function captureQrPhoto(clientId) {
  const input = document.getElementById("qr_photo_input");
  if (!input) return console.error("Foto-Input fehlt im DOM.");
  photoTargetId = clientId;
  input.value = "";
  input.click();
}

/**
 * Reads a picked image file, compresses it and stores it for the target client.
 * @param {Event} event - Change event of the file input.
 * @returns {Promise<void>}
 */
async function handlePhotoPicked(event) {
  const file = event.target.files[0];
  const client = findClientById(photoTargetId);
  if (!file || !client) return;
  try {
    const bitmap = await createImageBitmap(file);
    const dataUrl = compressToDataUrl(bitmap, getCropRect(null, bitmap.width, bitmap.height));
    if (!(await saveQrPhoto(client.id, dataUrl))) return;
    client.hasQrPhoto = true;
    updateAllViewsAndSave();
  } catch (err) {
    console.error("Foto verarbeiten fehlgeschlagen:", err);
    alert("Foto konnte nicht verarbeitet werden.");
  }
}

/**
 * Loads a client's QR photo and shows it in the photo dialog.
 * @param {string} clientId - Client id.
 * @returns {Promise<void>}
 */
async function showQrPhoto(clientId) {
  try {
    const dataUrl = await loadData(`qrPhotos/${clientId}`);
    if (!dataUrl) return alert("Kein Foto gespeichert.");
    shownPhotoDataUrl = dataUrl;
    const img = document.getElementById("photo_dialog_img");
    img.src = dataUrl;
    img.classList.remove("photo-dialog__img--zoomed");
    document.getElementById("photo_dialog").showModal();
  } catch (err) {
    console.error("QR-Foto laden fehlgeschlagen:", err);
    alert("Foto konnte nicht geladen werden (offline?).");
  }
}

/**
 * Toggles between fit-to-screen and enlarged view of the shown photo.
 * @returns {void}
 */
function togglePhotoZoom() {
  const img = document.getElementById("photo_dialog_img");
  if (img) img.classList.toggle("photo-dialog__img--zoomed");
}

/**
 * Converts the shown photo into a JPEG File object.
 * @returns {Promise<File>} Photo as file.
 * @throws {Error} If no photo is shown.
 */
async function getShownPhotoFile() {
  if (!shownPhotoDataUrl) throw new Error("Kein Foto geöffnet.");
  const blob = await (await fetch(shownPhotoDataUrl)).blob();
  return new File([blob], "qr-rechnung.jpg", { type: "image/jpeg" });
}

/**
 * Shares the shown photo (e.g. to gallery / banking app) or downloads it as fallback.
 * @returns {Promise<void>}
 */
async function shareShownPhoto() {
  try {
    const file = await getShownPhotoFile();
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "QR-Rechnung" });
    } else {
      downloadFile(file);
    }
  } catch (err) {
    if (err.name !== "AbortError") console.error("Teilen fehlgeschlagen:", err);
  }
}

/**
 * Triggers a browser download for the given file.
 * @param {File} file - File to download.
 * @returns {void}
 */
function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Closes the photo dialog and releases the shown photo.
 * @returns {void}
 */
function closePhotoDialog() {
  shownPhotoDataUrl = null;
  document.getElementById("photo_dialog").close();
}

/**
 * Wires up the file input and photo dialog controls.
 * @returns {void}
 */
function initQrPhoto() {
  const bindings = [
    ["qr_photo_input", "change", handlePhotoPicked],
    ["photo_dialog_img", "click", togglePhotoZoom],
    ["photo_dialog_share", "click", shareShownPhoto],
    ["photo_dialog_close", "click", closePhotoDialog]
  ];
  bindings.forEach(([id, type, handler]) => {
    const element = document.getElementById(id);
    if (element) element.addEventListener(type, handler);
    else console.error(`Element #${id} fehlt.`);
  });
}

document.addEventListener("DOMContentLoaded", initQrPhoto);
