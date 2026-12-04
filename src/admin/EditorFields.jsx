import { useRef, useState } from "react";

export function Field({ label, hint, children }) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function UploadButton({
  onUpload,
  multiple = false,
  video = false,
  disabled = false,
  children = "Upload foto",
}) {
  const ref = useRef(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        hidden
        multiple={multiple}
        accept={
          video
            ? "video/mp4,video/webm"
            : "image/jpeg,image/png,image/webp,image/gif"
        }
        onChange={async (event) => {
          const files = Array.from(event.target.files);
          event.target.value = "";
          if (files.length) await onUpload(files);
        }}
      />
      <button
        type="button"
        className="admin-button"
        disabled={disabled}
        onClick={() => ref.current.click()}
      >
        {children} <span aria-hidden="true">↑</span>
      </button>
    </>
  );
}

export function MediaField({
  label,
  value,
  onChange,
  upload,
  mediaUrl,
  video = false,
  required = false,
  disabled = false,
}) {
  const [error, setError] = useState("");
  const src = mediaUrl(value);
  return (
    <div className="media-field">
      <span className="editor-field-label">{label}</span>
      <div className="media-field-preview">
        {src ? (
          video ? (
            <video src={src} controls muted preload="metadata" />
          ) : (
            <img src={src} alt={label} />
          )
        ) : (
          <span>Belum ada media</span>
        )}
      </div>
      <div className="media-field-actions">
        <UploadButton
          video={video}
          disabled={disabled}
          onUpload={async (files) => {
            setError("");
            try {
              if (video && !["video/mp4", "video/webm"].includes(files[0].type))
                throw new Error("Pilih video MP4 atau WebM untuk media ini.");
              const assets = await upload(files, video);
              onChange(assets[0].url, assets[0].mimeType);
            } catch (error) {
              setError(error.message);
            }
          }}
        >
          {video ? "Upload video" : value ? "Ganti foto" : "Upload foto"}
        </UploadButton>
        {value && (
          <button
            type="button"
            className="admin-button danger"
            disabled={disabled}
            aria-label={`Hapus ${label}`}
            onClick={() => {
              setError("");
              onChange("");
            }}
          >
            {video ? "Hapus media" : "Hapus foto"}
          </button>
        )}
        <small>
          {video
            ? "MP4 / WebM · maks. 40 MB"
            : "JPG / PNG / WebP / GIF · maks. 8 MB"}
        </small>
      </div>
      <Field label="Atau gunakan URL media">
        <input
          value={value.startsWith("asset:") ? "" : value}
          placeholder={
            value.startsWith("asset:")
              ? "File upload tersimpan"
              : "https://… atau /images/…"
          }
          onChange={(event) => onChange(event.target.value)}
        />
      </Field>
      {required && !value && (
        <p className="admin-help">
          Media ini wajib diisi kembali sebelum diterbitkan.
        </p>
      )}
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
