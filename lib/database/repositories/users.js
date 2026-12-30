import "server-only";

import { pool } from "@/lib/database/pool";
import { withTransaction } from "@/lib/database/transactions";
import {
    findAllUsersWithSites as queryAllUsersWithSites,
    findAssignableUsers as queryAssignableUsers,
    findUserById as queryUserById,
    deleteUserWithoutSites as queryDeleteUserWithoutSites
} from "./userQueries.js";


export async function findAllUsersWithSites() {
    return await queryAllUsersWithSites(pool);
}


export async function findAssignableUsers(siteId) {
    return await queryAssignableUsers(siteId, pool);
}


export async function findUserById(userId) {
    return await queryUserById(userId, pool);
}


export async function deleteUserWithoutSites(userId) {
    return await withTransaction((client) =>
        queryDeleteUserWithoutSites(userId, client)
    );
}
