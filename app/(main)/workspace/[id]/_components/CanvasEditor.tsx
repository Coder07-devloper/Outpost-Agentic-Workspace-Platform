"use client";

import { useWorkspaceEditors } from '@/components/WorkspaceEditorContext';
import { useUser } from '@clerk/nextjs';
import { currentUser } from '@clerk/nextjs/server';
import React, { useMemo, useRef } from 'react'
import {useSyncDemo} from "@tldraw/sync"
import { atom, 
    computed, 
    createTLCurrentUser, 
    createUserId, 
    DefaultToolbar, 
    DefaultToolbarContent,
    type Editor,
    getUserPreferences,
    type TLComponents, 
    Tldraw, 
    type TLEditorSnapshot,
     UserRecordType } from 'tldraw';
import { colorForUser } from '@/lib/utils';
import { Prisma } from '@/lib/generated/prisma/client';
import { saveCanvasContent } from '@/actions/canvas';
import "tldraw/tldraw.css";

//save once drawing pauses for a second, not on every change.
const SAVE_DEBOUNCE_MS = 1000;

// A cleaner, single-page canvas: no style panel, page menu or main menu, and a vertical toolbar
// on the left with our Add table button.

const components: TLComponents={
    StylePanel: null,
    PageMenu: null,
    MainMenu: null,
    Toolbar: () => (
        <DefaultToolbar orientation="vertical">
            {/* {TODO: Add tabble button (ERD step)} */}
            <DefaultToolbarContent/>
        </DefaultToolbar>
    ),
};

const CanvasEditor = ({
    workspaceId,
    initialSnapshot,
}:{
    workspaceId: string;
    initialSnapshot: TLEditorSnapshot | null;
}) => {

    const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const {setCanvasEditor} = useWorkspaceEditors();
    const {user} = useUser();

    //Gives other collaborators this user's real name/avatar on their cursor instead of "New User".
    // Memoized on primitives because useSync reconnects whenever the users object changes.

    const userId = user?.id;
    const userName = user?.fullName ?? user?.username ?? "Anonymous";
    const userImageUrl = user?.imageUrl ?? "";

    const users = useMemo(()=>{
        if(!userId) return undefined;
        return {
            currentUser: atom(
                "currentUser",
                UserRecordType.create({
                    id: createUserId(userId),
                    name: userName,
                    color: colorForUser(userId),
                    imageUrl: userImageUrl,
                }),
            ),
        };
    }, [userId, userName, userImageUrl])

    // The editor's own identity (people menu, your own cursor) is seperate from what gets synced - 
    // pin its name/color to clerk too, keeping every other preference from tldraw's local storage.

    const currentUser= useMemo(()=>{
        if(!userId) return undefined;
        return createTLCurrentUser({
            userPreferences: computed("clerkUserPreferences", ()=>({
                ...getUserPreferences(),
                id: userId,
                name:userName,
                color: colorForUser(userId),
            })),
        });
    }, [userId, userName]);

    const store = useSyncDemo({roomId: `outpost-${workspaceId}`, users});

    // Runs once tldraw is ready. editor is the object for reading and changing the canvas.
    const handleMount = (editor: Editor) => {
        setCanvasEditor(editor);

        // seed from Postgres only when the room is empty, so a joining user doesn't overwrite
        // what others have already drawn
        if(initialSnapshot && editor.getCurrentPageShapeIds().size === 0){
            // Replaces the empty canvas with the one saved in Postgres.
            editor.loadSnapshot(initialSnapshot);
        }
        
        //store.listen: runs after every change to the canva's records (sshapes, arrows, and so on).
        editor.store.listen(()=>{
            // Restart the wait on every change, then save the whole canvas to Postgres.
            if (saveTimeout.current) clearTimeout(saveTimeout.current);

            saveTimeout.current = setTimeout(()=>{
                // getSnapshot() carries non-plain internals (schema is a class instance, not JSON) that
                // ocassionally fail to cross the server action boundary as "opaque temporary reference"
                //errors - round-tripping through JSON strips those and leaves genuinely plain data.
                const plainSnapshot = JSON.parse(
                    JSON.stringify(editor.getSnapshot())
                ) as Prisma.InputJsonValue;


                saveCanvasContent(workspaceId, plainSnapshot);
        
            }, SAVE_DEBOUNCE_MS);
        },
        {source:"user", scope:"document"},
        );

        // clear it on unamount (e.g switching to the document view) so nothing keeps a disposed editor.
        return() => setCanvasEditor(null);
    };


      return <div className='isolate h-full [&_.tlui-main-toolbar--vertical]:top-4!'>
        <Tldraw store={store}
        user={currentUser}
        onMount={handleMount}
        components={components}
        colorScheme="dark"/>
      </div>
    

}

export default CanvasEditor
