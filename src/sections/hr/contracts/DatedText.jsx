// A sentence holding dates: each is kept left to right, or it would read back
// to front among the Arabic.
const DatedText = ({ children }) =>
  children.split(/(\d{4}-\d{2}-\d{2})/).map((part, i) =>
    i % 2 ? (
      <bdi key={i} dir="ltr" className="text-nowrap">
        {part}
      </bdi>
    ) : (
      part
    )
  );

export default DatedText;
