import {
  DiscordIcon,
  ExcalLogo,
  GithubIcon,
  XBrandIcon,
  eyeIcon,
  historyIcon,
  loginIcon,
  share,
} from "@excalidraw/excalidraw/components/icons";
import { useI18n } from "@excalidraw/excalidraw/i18n";
import { MainMenu } from "@excalidraw/excalidraw/index";
import React from "react";

import { isDevEnv } from "@excalidraw/common";

import type { Theme } from "@excalidraw/element/types";

import { LanguageList } from "../app-language/LanguageList";
import { GITHUB_REPO_URL } from "../app_constants";
import { WORKSPACE_SHORTCUTS } from "../data/workspaceShortcuts";

import { saveDebugState } from "./DebugCanvas";
import { SaveIcon } from "./icons";

export const AppMainMenu: React.FC<{
  onCollabDialogOpen: () => any;
  isCollaborating: boolean;
  isCollabEnabled: boolean;
  theme: Theme | "system";
  refresh: () => void;
  isAuthenticated: boolean;
  hasActiveWorkspace: boolean;
  onWorkspacesOpen: () => void;
  onSaveWorkspace: () => void;
  onHistoryOpen: () => void;
  onShareOpen: () => void;
  onAuthOpen: () => void;
}> = React.memo((props) => {
  const { t } = useI18n();

  return (
    <MainMenu>
      <MainMenu.DefaultItems.LoadScene />
      <MainMenu.DefaultItems.SaveToActiveFile />
      <MainMenu.DefaultItems.Export />
      <MainMenu.DefaultItems.SaveAsImage />
      {props.isCollabEnabled && (
        <MainMenu.DefaultItems.LiveCollaborationTrigger
          isCollaborating={props.isCollaborating}
          onSelect={() => props.onCollabDialogOpen()}
        />
      )}
      <MainMenu.DefaultItems.CommandPalette className="highlighted" />
      <MainMenu.DefaultItems.SearchMenu />
      <MainMenu.DefaultItems.Help />
      <MainMenu.DefaultItems.ClearCanvas />
      <MainMenu.Separator />
      <MainMenu.Item
        icon={ExcalLogo}
        shortcut={WORKSPACE_SHORTCUTS.open}
        onSelect={props.onWorkspacesOpen}
        className="highlighted"
      >
        Workspaces
      </MainMenu.Item>
      <MainMenu.Item
        icon={SaveIcon}
        shortcut={WORKSPACE_SHORTCUTS.save}
        onSelect={props.onSaveWorkspace}
      >
        {props.hasActiveWorkspace ? "Save Workspace" : "Save to Cloud"}
      </MainMenu.Item>
      {props.hasActiveWorkspace && (
        <>
          <MainMenu.Item
            icon={historyIcon}
            shortcut={WORKSPACE_SHORTCUTS.history}
            onSelect={props.onHistoryOpen}
          >
            Version History
          </MainMenu.Item>
          <MainMenu.Item icon={share} onSelect={props.onShareOpen}>
            Share Workspace
          </MainMenu.Item>
        </>
      )}
      {!props.isAuthenticated && (
        <MainMenu.Item icon={loginIcon} onSelect={props.onAuthOpen}>
          Sign In
        </MainMenu.Item>
      )}
      <MainMenu.ItemLink
        icon={GithubIcon}
        href={GITHUB_REPO_URL}
        aria-label="GitHub"
      >
        GitHub
      </MainMenu.ItemLink>
      <MainMenu.ItemLink
        icon={XBrandIcon}
        href="https://x.com/excalidraw"
        aria-label="X"
      >
        {t("labels.followUs")}
      </MainMenu.ItemLink>
      <MainMenu.ItemLink
        icon={DiscordIcon}
        href="https://discord.gg/UexuTaE"
        aria-label="Discord"
      >
        {t("labels.discordChat")}
      </MainMenu.ItemLink>
      {isDevEnv() && (
        <MainMenu.Item
          icon={eyeIcon}
          onSelect={() => {
            if (window.visualDebug) {
              delete window.visualDebug;
              saveDebugState({ enabled: false });
            } else {
              window.visualDebug = { data: [] };
              saveDebugState({ enabled: true });
            }
            props?.refresh();
          }}
        >
          Visual Debug
        </MainMenu.Item>
      )}
      <MainMenu.Separator />
      <MainMenu.DefaultItems.Preferences />
      <MainMenu.DefaultItems.ToggleTheme allowSystemTheme theme={props.theme} />
      <MainMenu.ItemCustom>
        <LanguageList style={{ width: "100%" }} />
      </MainMenu.ItemCustom>
      <MainMenu.DefaultItems.ChangeCanvasBackground />
    </MainMenu>
  );
});
