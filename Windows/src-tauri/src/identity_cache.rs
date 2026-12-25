//! Volatile evidence only. A cache hit is never a grant. Callers must still
//! check the desktop, current windows, policy and process lifetime.
use crate::privacy::Identity;
use std::time::{Duration, Instant};

struct Entry {
    key: (u32, u64),
    expires: Instant,
    identity: Option<Identity>,
}
pub(crate) struct Cache {
    epoch: u64,
    entries: [Option<Entry>; 2],
}
impl Cache {
    pub const fn new() -> Self {
        Self {
            epoch: 0,
            entries: [None, None],
        }
    }
    pub fn epoch(&self) -> u64 {
        self.epoch
    }
    pub fn invalidate(&mut self) {
        self.epoch = self.epoch.wrapping_add(1);
        self.entries = [None, None];
    }
    pub fn get(&mut self, key: (u32, u64), now: Instant) -> Option<Option<Identity>> {
        let i = self
            .entries
            .iter()
            .position(|e| e.as_ref().is_some_and(|e| e.key == key && now < e.expires))?;
        self.entries.swap(0, i);
        Some(self.entries[0].as_ref()?.identity.clone())
    }
    pub fn insert(
        &mut self,
        epoch: u64,
        key: (u32, u64),
        now: Instant,
        identity: Option<Identity>,
    ) -> bool {
        if epoch != self.epoch {
            return false;
        }
        if self.entries[0].as_ref().is_none_or(|e| e.key != key) {
            self.entries[1] = self.entries[0].take();
        }
        let expires = now + Duration::from_secs(if identity.is_some() { 60 } else { 5 });
        self.entries[0] = Some(Entry {
            key,
            expires,
            identity,
        });
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn lifetime_eviction_expiry_and_revoked_inflight_results() {
        let mut c = Cache::new();
        let t = Instant::now();
        let token = c.epoch();
        let app = || {
            Some(Identity {
                name: "demo".into(),
                evidence: "a".into(),
                install: "b".into(),
            })
        };
        assert!(c.insert(token, (42, 1), t, app()));
        assert!(c.insert(token, (43, 2), t, None));
        assert!(c.get((42, 2), t).is_none());
        assert!(c.get((43, 2), t).unwrap().is_none());
        assert!(c.get((43, 2), t + Duration::from_secs(5)).is_none());
        assert!(c.get((42, 1), t + Duration::from_secs(59)).unwrap() == app());
        c.insert(token, (44, 3), t, None);
        assert!(c.get((43, 2), t).is_none());
        assert!(c.get((42, 1), t + Duration::from_secs(60)).is_none());
        c.invalidate();
        assert!(!c.insert(token, (42, 1), t, app()));
        assert!(c.get((42, 1), t).is_none());
        assert!(c.get((44, 3), t).is_none());
    }
}
