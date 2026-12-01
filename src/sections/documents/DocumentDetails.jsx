import React from "react";
import { detailRows } from "./documentView";

// A document's facts, as the server gives them (§20.8, §20.17).
const DocumentDetails = ({ document }) => (
  <dl className="row mb-0">
    {detailRows(document).map(([label, value]) => (
      <React.Fragment key={label}>
        <dt className="col-sm-4 text-muted fw-normal">{label}</dt>
        <dd className="col-sm-8">{value}</dd>
      </React.Fragment>
    ))}
  </dl>
);

export default DocumentDetails;
