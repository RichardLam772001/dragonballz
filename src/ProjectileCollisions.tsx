// @ts-ignore
import { Explosions } from "./Explosions.tsx";
// @ts-ignore
import { intersect } from "./Utils.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "./GameSettings.tsx";
// @ts-ignore
import { Character } from "./player/Character.tsx";
// @ts-ignore
import { Objects } from "./Objects.tsx";

// What happens when a ki blast or beam hits something.
//
// A projectile spends its power on whatever it hits and keeps going on what's left:
//  - vs a character: it spends as much as the health it actually removes. A hit that doesn't
//    kill spends everything; a kill with overkill carries on, weaker by the health it chewed through.
//  - vs an enemy projectile: both spend the weaker one's power (charge x special attack).
//    The weaker one is destroyed; a tie destroys both.
// Once a projectile's charge drops below collisions.minRemainingDamage it fizzles out.

export interface Projectile {
    damage: number;
    owner: Character;
    ownerSpecialAttack: number;
    destroyed: boolean;
    piercing: boolean;              // drills through everything at full power (e.g. special beam cannon)
    hitTargets: Set<Character>;     // never hits the same character twice
    getDimensions(): number[];
    hitDamage(defense: number): number;
    removeSelf(): void;
}

export const canHit = (projectile: Projectile, character: Character) =>
    character !== projectile.owner
    && character.getTeam() !== projectile.owner.getTeam()
    && character.stats.health > 0
    && !projectile.hitTargets.has(character);

export const destroyProjectile = (projectile: Projectile) => {
    projectile.destroyed = true;
    projectile.removeSelf();
};

const spend = (projectile: Projectile, remainingFraction: number) => {
    projectile.damage *= Math.max(0, remainingFraction);
    if (projectile.damage < GAME_SETTINGS.collisions.minRemainingDamage) {
        destroyProjectile(projectile);
    }
};

// Damages (or feeds, for energy absorbers) the character. Returns true if the projectile survives.
export const hitCharacter = (projectile: Projectile, character: Character): boolean => {
    projectile.hitTargets.add(character);

    if (character.specialMoves.absorbEnergy) {
        character.addEnergy(projectile.damage);
        if (!projectile.piercing) {
            destroyProjectile(projectile);
        }
        return !projectile.destroyed;
    }

    const damage = projectile.hitDamage(character.stats.defense);
    const healthBefore = Math.max(0, character.stats.health);
    character.removeHealth(damage, projectile.owner);

    if (!projectile.piercing) {
        const spent = Math.min(healthBefore, damage);
        spend(projectile, damage > 0 ? 1 - spent / damage : 0);
    }
    return !projectile.destroyed;
};

const power = (projectile: Projectile) => projectile.damage * projectile.ownerSpecialAttack;

const clash = (a: Projectile, b: Projectile, objects: Objects) => {
    const [x, y] = b.getDimensions();
    objects.addExplosion(new Explosions(x, y, objects, Math.min(a.damage, b.damage)));

    const [strong, weak] = power(a) >= power(b) ? [a, b] : [b, a];
    const remaining = power(strong) > 0 ? 1 - power(weak) / power(strong) : 0;
    destroyProjectile(weak);
    spend(strong, remaining);
};

// Clash with any overlapping enemy projectiles.
export const clashWithProjectiles = (projectile: Projectile, objects: Objects) => {
    for (const other of [...objects.getKiBlasts()]) {
        if (projectile.destroyed) {
            return;
        }
        if (other === projectile || other.destroyed || other.owner.getTeam() === projectile.owner.getTeam()) {
            continue;
        }
        if (intersect(projectile.getDimensions(), other.getDimensions())) {
            clash(projectile, other, objects);
        }
    }
};
