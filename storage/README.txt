Chama's Braids Beauty Salon — Persistent Database & Media Storage
=================================================================

This directory stores all persistent site data:
  ./storage/salon.db        SQLite database (settings, services, lookbook,
                            clients, notifications, and bookings)
  ./storage/images/         Uploaded salon photos (logo, studio photo, slides,
                            lookbook gallery, service cards)

How it works:
- Studio configuration, services, pricing, promotions, policies, clients,
  notifications, and client bookings are persisted in SQLite (`storage/salon.db`)
  using WAL mode for reliability.
- Every image uploaded in the Admin Dashboard is saved as a real file inside
  `storage/images/` and linked from the database.
- You can also drop image files (.jpg, .png, .webp, .gif, .svg) directly into
  `storage/images/` and they will appear in the Admin -> Images -> System Image
  Folder library.
- Optional environment variables to customize storage locations:
    SALON_STORAGE_DIR=/custom/path/to/storage
    SALON_IMAGES_DIR=/custom/path/to/images
    SALON_DB_PATH=/custom/path/to/salon.db
