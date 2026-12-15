import {
  ClipboardCheck,
  FileOutput,
  FileSignature,
  FileSpreadsheet,
  FileText,
  FolderGit2,
  FolderInput,
  FolderKanban,
  PencilLine,
  Workflow,
  Wrench,
} from "lucide-react";
import type { UiDictionary } from "./i18n";
import type { NavGroupId, OpenableToolId } from "../types/app";

export interface NavToolDef {
  id: OpenableToolId;
  groupId: NavGroupId;
  icon: typeof FileSignature;
  getLabel: (t: UiDictionary) => string;
  getDesc: (t: UiDictionary) => string;
}

export interface NavGroupDef {
  id: NavGroupId;
  icon: typeof FolderKanban;
  getLabel: (t: UiDictionary) => string;
  tools: OpenableToolId[];
}

export const NAV_TOOLS: Record<OpenableToolId, NavToolDef> = {
  pdf_sign: {
    id: "pdf_sign",
    groupId: "pdf_tools",
    icon: FileSignature,
    getLabel: (t) => t.navPdfSign,
    getDesc: (t) => t.pdfDesc,
  },
  excel_to_pdf: {
    id: "excel_to_pdf",
    groupId: "pdf_tools",
    icon: FileOutput,
    getLabel: (t) => t.navExcelPdf,
    getDesc: (t) => t.epDesc,
  },
  file_mover: {
    id: "file_mover",
    groupId: "file_organizer",
    icon: FolderInput,
    getLabel: (t) => t.navFileMover,
    getDesc: (t) => t.moverDesc,
  },
  logic_mapper: {
    id: "logic_mapper",
    groupId: "file_organizer",
    icon: Workflow,
    getLabel: (t) => t.navLogicMapper,
    getDesc: (t) => t.logicDesc,
  },
  folder_merger: {
    id: "folder_merger",
    groupId: "file_organizer",
    icon: FolderGit2,
    getLabel: (t) => t.navFolderMerger,
    getDesc: (t) => t.mergeDesc,
  },
  list_export: {
    id: "list_export",
    groupId: "file_utilities",
    icon: ClipboardCheck,
    getLabel: (t) => t.navAuditTool,
    getDesc: (t) => t.exportDesc,
  },
  bulk_rename: {
    id: "bulk_rename",
    groupId: "file_utilities",
    icon: PencilLine,
    getLabel: (t) => t.navOtherTool,
    getDesc: (t) => t.renameDesc,
  },
  contract_extractor: {
    id: "contract_extractor",
    groupId: "file_utilities",
    icon: FileSpreadsheet,
    getLabel: (t) => t.navContractExtract,
    getDesc: (t) => t.ceDesc,
  },
};

export const NAV_GROUPS: NavGroupDef[] = [
  {
    id: "pdf_tools",
    icon: FileText,
    getLabel: (t) => t.navGroupPdf,
    tools: ["pdf_sign", "excel_to_pdf"],
  },
  {
    id: "file_organizer",
    icon: FolderKanban,
    getLabel: (t) => t.navGroupOrganizer,
    tools: ["file_mover", "logic_mapper", "folder_merger"],
  },
  {
    id: "file_utilities",
    icon: Wrench,
    getLabel: (t) => t.navGroupUtilities,
    tools: ["list_export", "bulk_rename", "contract_extractor"],
  },
];

export function getGroupForTool(toolId: OpenableToolId): NavGroupDef | undefined {
  const tool = NAV_TOOLS[toolId];
  return NAV_GROUPS.find((g) => g.id === tool.groupId);
}
