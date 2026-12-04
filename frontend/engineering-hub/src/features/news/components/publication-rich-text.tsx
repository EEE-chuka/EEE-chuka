import type { ReactNode } from "react";
import type { PublicationRichTextNode } from "../types/publication.types";

function renderText(node: PublicationRichTextNode, key: string): ReactNode {
  let value: ReactNode = node.text ?? "";

  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") value = <strong key={`${key}-bold`}>{value}</strong>;
    if (mark.type === "italic") value = <em key={`${key}-italic`}>{value}</em>;
    if (mark.type === "underline") value = <u key={`${key}-underline`}>{value}</u>;
    if (mark.type === "strike") value = <s key={`${key}-strike`}>{value}</s>;
    if (mark.type === "code") value = <code key={`${key}-code`} className="rounded bg-slate-100 px-1.5 py-0.5 text-[.9em]">{value}</code>;
    if (mark.type === "link") {
      const href = mark.attrs?.href;
      if (typeof href === "string" && /^https?:\/\//i.test(href)) {
        value = <a key={`${key}-link`} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-800 underline underline-offset-4">{value}</a>;
      }
    }
  }

  return value;
}

function renderNode(node: PublicationRichTextNode, key: string): ReactNode {
  if (node.type === "text") return renderText(node, key);
  const children = node.content?.map((child, index) => renderNode(child, `${key}-${index}`));

  switch (node.type) {
    case "doc":
      return <>{children}</>;
    case "paragraph":
      return <p key={key}>{children}</p>;
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      if (level <= 1) return <h2 key={key} className="text-3xl font-bold tracking-tight text-slate-950">{children}</h2>;
      if (level === 2) return <h2 key={key} className="text-2xl font-bold tracking-tight text-slate-950">{children}</h2>;
      if (level === 3) return <h3 key={key} className="text-xl font-bold text-slate-950">{children}</h3>;
      return <h4 key={key} className="text-lg font-bold text-slate-950">{children}</h4>;
    }
    case "bulletList":
      return <ul key={key} className="list-disc space-y-2 pl-6">{children}</ul>;
    case "orderedList":
      return <ol key={key} className="list-decimal space-y-2 pl-6">{children}</ol>;
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return <blockquote key={key} className="border-l-4 border-indigo-200 pl-5 italic text-slate-600">{children}</blockquote>;
    case "codeBlock":
      return <pre key={key} className="overflow-x-auto rounded-xl bg-slate-950 p-5 text-sm text-slate-100"><code>{children}</code></pre>;
    case "hardBreak":
      return <br key={key} />;
    case "horizontalRule":
      return <hr key={key} className="border-slate-200" />;
    default:
      return null;
  }
}

export function PublicationRichText({ content }: { content: PublicationRichTextNode }) {
  return <div className="publication-rich-text space-y-6 text-base leading-8 text-slate-700">{renderNode(content, "document")}</div>;
}
