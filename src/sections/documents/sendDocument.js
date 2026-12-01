// Sending a document to one employee (backend API doc §20.17): the same
// document as between managers, with a recipient and a filing type, and never
// a وارد number, approvers or supporting files. Pure.
import { appendFormData, toFieldValues } from "./fieldValues.js";
import { baseFields, exportNumberToSend } from "./documentPayload.js";

export const toSendRequest = (form, template = null) => {
  const fields = {
    ...baseFields(form),
    recipient_id: Number(form.recipientId),
    filing_type: Number(form.filingType),
  };

  if (form.mode === "template" && template) {
    fields.template_id = template.id;
    const values = toFieldValues(template.fields, form.values);
    if (Object.keys(values).length > 0) fields.field_values = values;
    const exportNumber = exportNumberToSend(form.exportNumber ?? {});
    if (exportNumber !== undefined) fields.export_number = exportNumber;
    return { body: fields, multipart: false };
  }

  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => appendFormData(body, key, value));
  body.append("file", form.file);
  return { body, multipart: true };
};
