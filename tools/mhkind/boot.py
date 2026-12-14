import bpy, sys, os, addon_utils, importlib
ext = bpy.utils.user_resource('EXTENSIONS', path='user_default', create=True)
dst = os.path.join(ext, 'mpfb')
if not os.path.exists(dst):
    os.symlink('/home/claude/mpfb2/src/mpfb', dst)
bpy.ops.extensions.repo_refresh_all() if hasattr(bpy.ops.extensions,'repo_refresh_all') else None
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True, handle_error=lambda e: print('ERR', e))
def imp(path, key):
    for m in list(sys.modules):
        if m.endswith(path): return getattr(importlib.import_module(m), key)
    raise ValueError(path)
HumanService = imp('mpfb.services.humanservice','HumanService')
LocationService = imp('mpfb.services.locationservice','LocationService')
AssetService = imp('mpfb.services.assetservice','AssetService')
TargetService = imp('mpfb.services.targetservice','TargetService')
HumanObjectProperties = imp('mpfb.entities.objectproperties','HumanObjectProperties')
