
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import "./Documents.css";

function Documents() {
  const { applicationId } = useParams();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeDocument, setActiveDocument] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load documents already generated for this application.
  const fetchDocuments = async () => {
    try {
      setError("");

      const response = await api.get(
        `/api/v1/applications/${applicationId}/documents`
      );

      setDocuments(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load application documents. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [applicationId]);

  // Find a document using its document type.
  const getDocument = (type) => {
    return documents.find(
      (document) =>
        document.documentType === type &&
        document.status === "GENERATED"
    );
  };

  const kfsDocument = getDocument("KFS");
  const agreementDocument = getDocument("AGREEMENT");

  const bothDocumentsGenerated =
    Boolean(kfsDocument) && Boolean(agreementDocument);

  // Generate both KFS and Agreement PDFs.
  const handleGenerateDocuments = async () => {
    try {
      setGenerating(true);
      setError("");
      setMessage("");

      await api.post(
        `/api/v1/applications/${applicationId}/documents/generate`
      );

      await fetchDocuments();

      setMessage("KFS and Agreement documents generated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to generate documents. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  };

  // View or download a PDF using the document ID.
  const handleDocumentAction = async (document, action) => {
    try {
      setActiveDocument(`${document.documentId}-${action}`);
      setError("");

      const response = await api.get(
        `/api/v1/applications/${applicationId}/documents/${document.documentId}/${action}`,
        {
          responseType: "blob",
        }
      );

      const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
      });

      const fileUrl = window.URL.createObjectURL(pdfBlob);

      const link = window.document.createElement("a");
      link.href = fileUrl;

      if (action === "download") {
        link.download = document.fileName || `${document.documentType}.pdf`;
      } else {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      // Give the browser time to open or download the PDF.
      window.setTimeout(() => {
        window.URL.revokeObjectURL(fileUrl);
      }, 60000);
    } catch (err) {
      setError(
        "Unable to " +
        (action === "view" ? "view" : "download") +
        " this PDF. Please try again."
      );
    } finally {
      setActiveDocument(null);
    }
  };

  const handleContinue = () => {
    if (!bothDocumentsGenerated) {
      return;
    }

    // Final Review route will be added after confirming its backend API.
    navigate(`/fo/applications/${applicationId}/final-review`);
  };

  if (loading) {
    return (
      <div className="documents-page">
        <p>Loading application documents...</p>
      </div>
    );
  }

  return (
    <div className="documents-page">
      <div className="documents-heading">
        <div>
          <h1>KFS & Agreement Documents</h1>
          <p>
            Application Reference: <strong>{applicationId}</strong>
          </p>
        </div>
      </div>

      {error && <div className="documents-error">{error}</div>}
      {message && <div className="documents-success">{message}</div>}

      <div className="documents-info">
        Review and download the Key Fact Statement and Loan Agreement
        before proceeding to the final review stage.
      </div>

      <div className="document-card">
        <div className="document-card-header">
          <div>
            <span className="document-step">DOCUMENT 01</span>
            <h2>Key Fact Statement (KFS)</h2>
            <p>Review the key terms and details of the loan.</p>
          </div>

          <span
            className={
              kfsDocument
                ? "document-status generated"
                : "document-status pending"
            }
          >
            {kfsDocument ? "GENERATED" : "NOT GENERATED"}
          </span>
        </div>

        {kfsDocument ? (
          <div className="document-actions">
            <span className="document-file-name">
              {kfsDocument.fileName || "KFS.pdf"}
            </span>

            <div className="document-buttons">
              <button
                type="button"
                onClick={() => handleDocumentAction(kfsDocument, "view")}
                disabled={activeDocument !== null}
                className="document-secondary-button"
              >
                {activeDocument === `${kfsDocument.documentId}-view`
                  ? "Opening..."
                  : "View PDF"}
              </button>

              <button
                type="button"
                onClick={() => handleDocumentAction(kfsDocument, "download")}
                disabled={activeDocument !== null}
                className="document-secondary-button"
              >
                {activeDocument === `${kfsDocument.documentId}-download`
                  ? "Downloading..."
                  : "Download PDF"}
              </button>
            </div>
          </div>
        ) : (
          <p className="document-pending-text">
            KFS document has not been generated yet.
          </p>
        )}
      </div>

      <div className="document-card">
        <div className="document-card-header">
          <div>
            <span className="document-step">DOCUMENT 02</span>
            <h2>Loan Agreement</h2>
            <p>Review the loan agreement document.</p>
          </div>

          <span
            className={
              agreementDocument
                ? "document-status generated"
                : "document-status pending"
            }
          >
            {agreementDocument ? "GENERATED" : "NOT GENERATED"}
          </span>
        </div>

        {agreementDocument ? (
          <div className="document-actions">
            <span className="document-file-name">
              {agreementDocument.fileName || "AGREEMENT.pdf"}
            </span>

            <div className="document-buttons">
              <button
                type="button"
                onClick={() =>
                  handleDocumentAction(agreementDocument, "view")
                }
                disabled={activeDocument !== null}
                className="document-secondary-button"
              >
                {activeDocument === `${agreementDocument.documentId}-view`
                  ? "Opening..."
                  : "View PDF"}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDocumentAction(agreementDocument, "download")
                }
                disabled={activeDocument !== null}
                className="document-secondary-button"
              >
                {activeDocument === `${agreementDocument.documentId}-download`
                  ? "Downloading..."
                  : "Download PDF"}
              </button>
            </div>
          </div>
        ) : (
          <p className="document-pending-text">
            Loan Agreement has not been generated yet.
          </p>
        )}
      </div>

      <div className="documents-generate-area">
        <button
          type="button"
          onClick={handleGenerateDocuments}
          disabled={generating || bothDocumentsGenerated}
          className="documents-primary-button"
        >
          {generating
            ? "Generating Documents..."
            : bothDocumentsGenerated
              ? "Documents Generated"
              : "Generate KFS & Agreement"}
        </button>
      </div>

      <div className="documents-footer">
        <div>
          <h3>Next Step: Final Review & Disbursement</h3>
          <p>
            {bothDocumentsGenerated
              ? "Both documents are generated. You can proceed."
              : "Generate both documents to enable the Continue button."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={!bothDocumentsGenerated}
          className="documents-continue-button"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

export default Documents;
