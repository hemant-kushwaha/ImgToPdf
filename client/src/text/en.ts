export const text = {
  app: {
    name: "ImageToPDF",
    description:
      "Turn several images into one PDF. Free, fast, and your images never leave your device.",
  },
  home: {
    title: "ImageToPDF",
    tagline: "Turn your photos into one PDF. Free, and nothing is uploaded.",
  },
  add: {
    addImages: "Add images",
    addMore: "Add more",
    takePhoto: "Take photo",
    privacy: "Your photos never leave this device",
    adding: (n: number, m: number) => `Adding ${n} of ${m}`,
  },
  grid: {
    page: (n: number) => `Page ${n}`,
    removePage: (n: number) => `Remove page ${n}`,
    moveEarlier: (n: number) => `Move page ${n} earlier`,
    moveLater: (n: number) => `Move page ${n} later`,
    rotatePage: (n: number) => `Rotate page ${n}`,
    dragPage: (n: number) => `Drag page ${n}`,
    drag: {
      instructions:
        "To move a page, press space or enter to pick it up, use the arrow keys to move it, then press space or enter to drop it. Press escape to cancel.",
      pickedUp: (n: number) => `Picked up page ${n}.`,
      movedOver: (n: number, m: number) => `Page ${n} is over position ${m}.`,
      dropped: (n: number, m: number) =>
        `Page ${n} was dropped at position ${m}.`,
      cancelled: (n: number) => `Moving page ${n} was cancelled.`,
    },
  },
  settings: {
    heading: "PDF settings",
    pageSize: {
      legend: "Page size",
      a4: "A4",
      letter: "Letter",
      fit: "Fit to image",
    },
    orientation: {
      legend: "Orientation",
      auto: "Auto",
      portrait: "Portrait",
      landscape: "Landscape",
    },
    margin: {
      legend: "Margins",
      none: "None",
      small: "Small",
      large: "Large",
    },
    quality: {
      legend: "Quality",
      high: "High",
      medium: "Medium",
      small: "Small",
    },
  },
  create: {
    fileNameLabel: "File name",
    createButton: "Create PDF",
    building: (n: number, m: number) => `Building page ${n} of ${m}`,
    readyHeading: "Your PDF is ready",
    size: (s: string) => `Size: ${s}`,
    download: "Download PDF",
    error: "The PDF could not be created.",
    errorHint: "Try Small quality or fewer images",
  },
  messages: {
    heic: (fileName: string) =>
      `${fileName} is a HEIC photo, which this app cannot read yet. Change your camera to save JPEG, or share it as JPEG, then add it again.`,
    unsupported: (fileName: string) =>
      `${fileName} is not a JPEG, PNG or WEBP image, so it was skipped.`,
    failed: (fileName: string) =>
      `${fileName} could not be opened, so it was skipped.`,
    limit: (refused: number, max: number) =>
      `You can add up to ${max} images. ${refused} ${refused === 1 ? "image was" : "images were"} not added.`,
  },
} as const;
