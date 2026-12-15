import React, { useEffect, useRef, useState } from "react";

import { useAuth } from "../auth/AuthContext";
import { WORKSPACE_SHORTCUTS } from "../data/workspaceShortcuts";

import { FolderIcon, LoginIcon, LogoutIcon } from "./icons";

import "./AccountMenu.scss";

function getInitials(name: string, email: string): string {
  const source = name.trim() || email;
  return source.slice(0, 2).toUpperCase();
}

export const AccountMenu: React.FC<{
  onOpenWorkspaces: () => void;
}> = ({ onOpenWorkspaces }) => {
  const { user, isLoading, openAuthModal, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const doc = containerRef.current?.ownerDocument;
    if (!doc) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    doc.addEventListener("mousedown", handleOutsideClick);
    return () => doc.removeEventListener("mousedown", handleOutsideClick);
  }, [menuOpen]);

  if (isLoading) {
    return null;
  }

  if (!user) {
    return (
      <button
        type="button"
        className="account-menu__signin"
        onClick={openAuthModal}
      >
        {LoginIcon}
        <span>Sign In</span>
      </button>
    );
  }

  return (
    <div className="account-menu" ref={containerRef}>
      <button
        type="button"
        className="account-menu__trigger"
        onClick={() => setMenuOpen((prev) => !prev)}
        title={`${user.name} (${user.email})`}
        aria-expanded={menuOpen}
      >
        <span className="account-menu__avatar">
          {getInitials(user.name, user.email)}
        </span>
      </button>

      {menuOpen && (
        <div className="account-menu__dropdown">
          <div className="account-menu__profile">
            <div className="account-menu__name">{user.name}</div>
            <div className="account-menu__email">{user.email}</div>
          </div>
          <button
            type="button"
            className="account-menu__item"
            onClick={() => {
              setMenuOpen(false);
              onOpenWorkspaces();
            }}
          >
            {FolderIcon}
            <span>My Workspaces</span>
            <span className="account-menu__shortcut">
              {WORKSPACE_SHORTCUTS.open}
            </span>
          </button>
          <button
            type="button"
            className="account-menu__item account-menu__item--danger"
            onClick={async () => {
              setMenuOpen(false);
              await signOut();
            }}
          >
            {LogoutIcon}
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
};
