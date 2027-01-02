import clsx from "clsx";

// A native file picker that looks like whatever is passed in.
export default function FileButton({ accept, multiple, disabled, onFiles, className, children }) {
  const choose = (files) => files.length && onFiles(multiple ? files : files.slice(0, 1));
  return (
    <label
      className={clsx(
        className,
        "cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink has-disabled:pointer-events-none has-disabled:opacity-50",
      )}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (!disabled) choose([...event.dataTransfer.files]);
      }}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          const files = [...event.target.files];
          event.target.value = "";
          choose(files);
        }}
      />
      {children}
    </label>
  );
}
